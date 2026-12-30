package ru.parazovet.app

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.edit
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

fun lastReply(guests: List<Guest>) =
    guests.filter { it.status != "PENDING" }.maxOfOrNull { it.replied }.orEmpty()

fun canNotify(context: Context): Boolean {
    val manager = context.getSystemService(NotificationManager::class.java)
    return (Build.VERSION.SDK_INT < 33 || context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) ==
        PackageManager.PERMISSION_GRANTED) && manager.areNotificationsEnabled() &&
        manager.getNotificationChannel("replies")?.importance != NotificationManager.IMPORTANCE_NONE
}

// No third-party push credentials. Android chooses when background checks can run.
class ReplyWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
    companion object {
        private const val JOB = "guest-replies"
        private const val ID = 35
        private fun prefs(context: Context) = context.getSharedPreferences(JOB, Context.MODE_PRIVATE)

        fun start(context: Context, data: Snapshot, guests: List<Guest>) {
            val request = PeriodicWorkRequestBuilder<ReplyWorker>(30, TimeUnit.MINUTES)
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .build()
            prefs(context).edit {
                putString("request", request.id.toString())
                putString("project", data.project)
                putString("since", lastReply(guests))
            }
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(JOB, ExistingPeriodicWorkPolicy.CANCEL_AND_REENQUEUE, request)
        }

        fun stop(context: Context) {
            prefs(context).edit { clear() }
            WorkManager.getInstance(context).cancelUniqueWork(JOB)
            context.getSystemService(NotificationManager::class.java).cancel(ID)
        }
    }

    override fun doWork(): Result {
        val ctx = applicationContext
        val prefs = prefs(ctx)
        fun active() = !isStopped && prefs.getString("request", null) == id.toString() && canNotify(ctx)
        if (!active()) return Result.success()
        return try {
            val data = Vault(ctx).read()
            if (!data.notifications || data.owner.isEmpty() || prefs.getString("project", null) != data.project)
                return Result.success()
            val api = Api()
            val user = api.account()
            if (user?.owner != data.owner || user.projects.none { it.id == data.project && it.status == "PUBLISHED" })
                return Result.success()
            val latest = lastReply(api.guests(data.project))
            if (latest > prefs.getString("since", "").orEmpty() && active()) {
                val manager = ctx.getSystemService(NotificationManager::class.java)
                manager.createNotificationChannel(NotificationChannel("replies", "Ответы гостей", NotificationManager.IMPORTANCE_DEFAULT))
                val intent = Intent(ctx, MainActivity::class.java).setAction("ru.parazovet.app.REPLIES")
                    .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                val tap = PendingIntent.getActivity(ctx, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
                val notification = Notification.Builder(ctx, "replies").setSmallIcon(R.drawable.rings)
                    .setContentTitle("Новые ответы гостей").setContentText("Открыть список в «Пара зовёт»")
                    .setContentIntent(tap).setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).build()
                if (Build.VERSION.SDK_INT < 33 || ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) ==
                    PackageManager.PERMISSION_GRANTED) {
                    manager.notify(ID, notification)
                    prefs.edit { putString("since", latest) }
                }
            }
            Result.success()
        } catch (_: Exception) {
            // Keep the previous watermark. The next periodic check will see the same reply.
            Result.success()
        }
    }
}
