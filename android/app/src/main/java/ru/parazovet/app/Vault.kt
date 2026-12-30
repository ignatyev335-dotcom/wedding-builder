package ru.parazovet.app

import android.content.Context
import android.util.AtomicFile
import org.json.JSONObject
import java.io.File
import java.io.FileNotFoundException

// Separate local drafts and each account. No WebView session or guest roster here.
class Vault(context: Context) {
    private val dir = context.noBackupFilesDir
    private val current = AtomicFile(File(dir, "current"))
    private fun file(owner: String) = AtomicFile(File(dir,
        if (owner.isEmpty()) "local.json" else "plan-${checkedId(owner)}.json"))

    fun active(): String = try {
        current.readFully().decodeToString()
    } catch (_: FileNotFoundException) {
        ""
    }

    fun read(owner: String = active()): Snapshot = try {
        snapshotFrom(JSONObject(file(owner).readFully().decodeToString())).also { check(it.owner == owner) }
    } catch (_: FileNotFoundException) {
        Snapshot(owner)
    }

    fun write(data: Snapshot) = save(file(data.owner), data.json().toString())
    fun select(owner: String) = save(current, owner)
    fun remove(owner: String) = file(owner).delete()

    private fun save(file: AtomicFile, value: String) {
        val out = file.startWrite()
        try {
            out.write(value.encodeToByteArray())
            file.finishWrite(out)
        } catch (e: Exception) {
            file.failWrite(out)
            throw e
        }
    }
}
