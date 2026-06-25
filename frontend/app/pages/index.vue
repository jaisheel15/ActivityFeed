<template>
    <div class="container">
        <h1>Activity Feed</h1>

        <!-- User selector -->
        <div class="user-bar">
            <label>User ID</label>
            <input v-model="userId" placeholder="paste a UUID..." />
            <button @click="generateUser">Generate random user</button>
        </div>

        <!-- Fire events manually -->
        <div class="event-bar">
            <label>Fire an event</label>
            <select v-model="selectedType">
                <option v-for="t in eventTypes" :key="t" :value="t">{{ t }}</option>
            </select>
            <button @click="fireEvent" :disabled="!userId">Fire</button>
        </div>

        <!-- Filter -->
        <div class="filter-bar">
            <label>Filter by type</label>
            <select v-model="filterType">
                <option value="">All</option>
                <option v-for="t in eventTypes" :key="t" :value="t">{{ t }}</option>
            </select>
            <button @click="loadFeed">Refresh</button>
        </div>

        <!-- Feed -->
        <div v-if="loading" class="loading">Loading...</div>
        <div v-else-if="!userId" class="empty">Enter or generate a user ID above</div>
        <div v-else-if="events.length === 0" class="empty">No events yet — fire some above</div>
        <div v-else class="feed">
            <div v-for="event in events" :key="event.event_id" class="event-card">
                <span class="badge" :class="event.event_type">{{ event.event_type }}</span>
                <span class="time">{{ formatTime(event.event_time) }}</span>
                <pre class="meta">{{ JSON.stringify(event.metadata, null, 2) }}</pre>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { api, type EventType } from '~/utils/api'

const userId = ref('')
const selectedType = ref<EventType>('page_view')
const filterType = ref<EventType | ''>('')
const events = ref([])
const loading = ref(false)

const eventTypes: EventType[] = [ 'page_view', 'click', 'purchase', 'login', 'logout' ]

function generateUser() {
    // Simple UUID v4 generator
    userId.value = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = Math.random() * 16 | 0
        return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16)
    })
    loadFeed()
}

async function fireEvent() {
    if (!userId.value) return
    const metadata = { page: '/home', timestamp: Date.now() }
    await api.postEvent(userId.value, selectedType.value, metadata)
    await loadFeed()  // refresh feed after firing
}

async function loadFeed() {
    if (!userId.value) return
    loading.value = true
    try {
        const data = await api.getEvents(
            userId.value,
            filterType.value || undefined
        )
        events.value = data.events
    } finally {
        loading.value = false
    }
}

function formatTime(iso: string) {
    return new Date(iso).toLocaleString()
}

watch([ userId, filterType ], loadFeed)
</script>

<style scoped>
.container {
    max-width: 800px;
    margin: 2rem auto;
    padding: 0 1rem;
    font-family: sans-serif;
}

h1 {
    font-size: 1.5rem;
    margin-bottom: 1.5rem;
}

.user-bar,
.event-bar,
.filter-bar {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 1rem;
    flex-wrap: wrap;
}

label {
    font-size: 0.85rem;
    color: #666;
    min-width: 90px;
}

input,
select {
    padding: 0.4rem 0.6rem;
    border: 1px solid #ddd;
    border-radius: 6px;
    font-size: 0.9rem;
}

input {
    flex: 1;
    min-width: 200px;
}

button {
    padding: 0.4rem 1rem;
    background: #1a1a1a;
    color: white;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-size: 0.9rem;
}

button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.feed {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    margin-top: 1.5rem;
}

.event-card {
    border: 1px solid #eee;
    border-radius: 8px;
    padding: 0.75rem 1rem;
}

.badge {
    font-size: 0.75rem;
    padding: 0.2rem 0.5rem;
    border-radius: 4px;
    font-weight: 600;
    margin-right: 0.5rem;
}

.page_view {
    background: #e8f4fd;
    color: #1565c0;
}

.click {
    background: #e8f5e9;
    color: #2e7d32;
}

.purchase {
    background: #fff3e0;
    color: #e65100;
}

.login {
    background: #f3e5f5;
    color: #6a1b9a;
}

.logout {
    background: #fce4ec;
    color: #880e4f;
}

.time {
    font-size: 0.8rem;
    color: #999;
}

.meta {
    font-size: 0.75rem;
    color: #666;
    margin: 0.5rem 0 0;
    background: #f9f9f9;
    padding: 0.5rem;
    border-radius: 4px;
}

.empty,
.loading {
    color: #999;
    text-align: center;
    margin-top: 2rem;
}
</style>