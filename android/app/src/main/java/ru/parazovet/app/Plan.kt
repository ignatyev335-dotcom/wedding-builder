package ru.parazovet.app

// Keep a common ancestor until the server confirms the exact revision.
data class Plan(val base: Fields = emptyMap(), val revision: Int = 0, val values: Fields = base) {
    val dirty get() = values != base

    fun edit(patch: Fields) = copy(values = (values + patch).filterValues { it.isNotEmpty() })

    fun reconcile(server: Plan): Merge {
        val keys = base.keys + values.keys + server.values.keys
        val conflicts = mutableSetOf<String>()
        val phone = server.values.toMutableMap()
        val site = server.values.toMutableMap()
        for ((group, fields) in keys.groupBy(::objectKey)) {
            val mine = fields.any { base[it] != values[it] }
            val theirs = fields.any { base[it] != server.values[it] }
            if (!mine) continue
            val conflict = theirs && fields.any { values[it] != server.values[it] }
            if (conflict) conflicts += group
            for (key in fields) {
                val value = values[key]
                if (value == null) phone.remove(key) else phone[key] = value
                if (!conflict) {
                    if (value == null) site.remove(key) else site[key] = value
                }
            }
        }
        return Merge(server.copy(values = phone), conflicts, server.copy(values = site))
    }
}

data class Merge(val plan: Plan, val conflicts: Set<String>, val preferSite: Plan)

// A removed custom expense/task and its amount or checkbox must move together.
private fun objectKey(key: String): String = when {
    key.startsWith("cost:") -> "expense:" + key.substringAfter(':')
    key.startsWith("date:") || key.startsWith("done:") -> key.substringAfter(':')
    else -> key
}
