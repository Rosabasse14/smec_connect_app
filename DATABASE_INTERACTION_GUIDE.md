# How the Code Interacts with the Database

This document explains how the SMEC Connect application interacts with the Supabase database.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    React Application                         │
│  (Frontend: React + TypeScript + Vite)                      │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│              Supabase JavaScript Client                      │
│  (@supabase/supabase-js)                                     │
│  - REST API calls                                           │
│  - Realtime subscriptions                                    │
│  - Authentication                                            │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│              Supabase Backend                                │
│  - PostgreSQL Database                                       │
│  - Row Level Security (RLS)                                 │
│  - Realtime Engine                                           │
│  - Authentication Service                                    │
└─────────────────────────────────────────────────────────────┘
```

## 1. Client Initialization

**File:** `src/lib/supabase.ts`

```typescript
import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
```

**How it works:**
- Creates a single Supabase client instance
- Uses environment variables for URL and API key
- TypeScript types ensure type safety (from `database.types.ts`)
- Client handles all HTTP requests and WebSocket connections

## 2. Database Operations

### 2.1 Querying Data (SELECT)

**Pattern:**
```typescript
const { data, error } = await supabase
  .from('table_name')
  .select('*')
  .eq('column', 'value')
  .order('created_at', { ascending: false });
```

**Example from EventsView:**
```typescript
const { data, error } = await supabase
  .from('events')
  .select('*')
  .gte('start_time', new Date().toISOString())
  .order('start_time', { ascending: true });
```

**Query Builder Methods:**
- `.select()` - Choose columns to retrieve
- `.eq()` - Equal to
- `.neq()` - Not equal to
- `.gt()` / `.gte()` - Greater than / Greater than or equal
- `.lt()` / `.lte()` - Less than / Less than or equal
- `.or()` - OR condition
- `.and()` - AND condition
- `.order()` - Sort results
- `.limit()` - Limit number of results
- `.maybeSingle()` - Get single result or null

### 2.2 Inserting Data (INSERT)

**Pattern:**
```typescript
const { data, error } = await supabase
  .from('table_name')
  .insert([{ column1: 'value1', column2: 'value2' }]);
```

**Example from AuthContext (sign up):**
```typescript
const { error: profileError } = await supabase
  .from('profiles')
  .insert({
    id: data.user.id,
    email,
    full_name: fullName,
    role,
    language_preference: 'en',
  });
```

### 2.3 Updating Data (UPDATE)

**Pattern:**
```typescript
const { error } = await supabase
  .from('table_name')
  .update({ column: 'new_value' })
  .eq('id', recordId);
```

**Example from ChatModal (mark as read):**
```typescript
await supabase.from('messages')
  .update({ read: true })
  .eq('recipient_id', me)
  .eq('sender_id', other)
  .eq('read', false);
```

### 2.4 Deleting Data (DELETE)

**Pattern:**
```typescript
const { error } = await supabase
  .from('table_name')
  .delete()
  .eq('id', recordId);
```

**Example from ChatModal (delete message):**
```typescript
const { error } = await supabase
  .from('messages')
  .delete()
  .eq('id', messageId)
  .eq('sender_id', me);
```

### 2.5 Upsert (INSERT or UPDATE)

**Pattern:**
```typescript
const { error } = await supabase
  .from('table_name')
  .upsert([{ id: '123', column: 'value' }], { 
    onConflict: 'id' 
  });
```

**Example from EventsView (register for event):**
```typescript
await supabase.from('event_registrations')
  .upsert([{
    event_id: eventId,
    user_id: profile.id,
    status: 'registered',
  }], { onConflict: 'event_id,user_id' });
```

## 3. Realtime Subscriptions

Supabase provides realtime updates via WebSocket connections. The app subscribes to database changes.

### 3.1 Message Realtime Updates

**File:** `src/components/networking/ChatModal.tsx`

```typescript
const channel = supabase
  .channel(`messages-chat-${me}-${other}`)
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'messages',
    filter: `sender_id=eq.${me}`
  }, (payload) => {
    const msg = payload.new as MessageRow;
    if (msg.recipient_id === other) {
      setMessages((prev) => [...prev, msg]);
    }
  })
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'messages'
  }, (payload) => {
    const msg = payload.new as MessageRow;
    setMessages((prev) => prev.map((m) => (m.id === msg.id ? msg : m)));
  })
  .on('postgres_changes', {
    event: 'DELETE',
    schema: 'public',
    table: 'messages'
  }, (payload) => {
    const deletedId = payload.old.id;
    setMessages((prev) => prev.filter((m) => m.id !== deletedId));
  })
  .subscribe();
```

**How it works:**
1. Creates a named channel for the conversation
2. Listens for INSERT, UPDATE, DELETE events
3. Filters by sender/recipient IDs
4. Updates React state when changes occur
5. Cleans up subscription on component unmount

### 3.2 Message Threads Realtime

**File:** `src/components/views/MessagesView.tsx`

```typescript
const channel = supabase
  .channel(`messages-threads-${me}`)
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'messages',
    filter: `sender_id=eq.${me}`
  }, () => {
    loadThreads(); // Reload thread list
  })
  .subscribe();
```

## 4. Authentication

**File:** `src/contexts/AuthContext.tsx`

### 4.1 Sign Up
```typescript
const { data, error } = await supabase.auth.signUp({
  email,
  password,
});
```

### 4.2 Sign In
```typescript
const { error } = await supabase.auth.signInWithPassword({
  email,
  password,
});
```

### 4.3 Sign Out
```typescript
const { error } = await supabase.auth.signOut();
```

### 4.4 Session Management
```typescript
// Get current session
supabase.auth.getSession().then(({ data: { session } }) => {
  setUser(session?.user ?? null);
});

// Listen for auth state changes
supabase.auth.onAuthStateChange((_event, session) => {
  setUser(session?.user ?? null);
});
```

## 5. Row Level Security (RLS)

All database operations are subject to RLS policies defined in the database.

**How RLS works:**
1. User authenticates → Gets JWT token
2. Supabase client includes token in requests
3. Database checks RLS policies
4. Only returns data user is allowed to see

**Example Policy:**
```sql
CREATE POLICY "Users can view their messages"
  ON messages FOR SELECT
  TO authenticated
  USING (auth.uid() = sender_id OR auth.uid() = recipient_id);
```

This means:
- Users can only SELECT messages where they are sender OR recipient
- Admin role can bypass this (see migration files)

## 6. Error Handling

**Standard Pattern:**
```typescript
try {
  const { data, error } = await supabase
    .from('table')
    .select('*');
  
  if (error) throw error;
  // Use data
} catch (error) {
  console.error('Error:', error);
  // Handle error (show message, etc.)
}
```

## 7. Type Safety

**File:** `src/lib/database.types.ts`

TypeScript types are generated from the database schema:

```typescript
type Profile = Database['public']['Tables']['profiles']['Row'];
type Message = Database['public']['Tables']['messages']['Row'];
```

This provides:
- Autocomplete for table/column names
- Type checking for data structures
- Compile-time error detection

## 8. Common Patterns in the Codebase

### 8.1 Loading Data on Mount
```typescript
useEffect(() => {
  loadData();
}, []);

const loadData = async () => {
  const { data, error } = await supabase.from('table').select('*');
  if (error) throw error;
  setData(data);
};
```

### 8.2 Conditional Queries
```typescript
let query = supabase.from('resources').select('*');

if (selectedCategory !== 'all') {
  query = query.eq('category', selectedCategory);
}

const { data } = await query;
```

### 8.3 Complex Filters
```typescript
const { data } = await supabase
  .from('messages')
  .select('*')
  .or(`sender_id.eq.${me},recipient_id.eq.${me}`)
  .order('created_at', { ascending: false });
```

### 8.4 Optimistic Updates
```typescript
// Add to UI immediately
setMessages((prev) => [...prev, optimisticMessage]);

// Then send to server
const { data, error } = await supabase.from('messages').insert([...]);
if (error) {
  // Rollback optimistic update
  setMessages((prev) => prev.filter(m => m.id !== optimisticMessage.id));
}
```

## 9. Data Flow Example: Sending a Message

```
1. User types message → React state
   ↓
2. User clicks send → handleSendMessage()
   ↓
3. Optimistic update → Add to UI immediately
   ↓
4. API call → supabase.from('messages').insert([...])
   ↓
5. Database → INSERT into messages table
   ↓
6. RLS check → Verify user can insert
   ↓
7. Realtime trigger → Broadcast to subscribers
   ↓
8. Other users → Receive via WebSocket
   ↓
9. UI update → React state updates automatically
```

## 10. Security Considerations

1. **Anon Key**: Public but limited by RLS policies
2. **JWT Tokens**: Automatically included in requests
3. **RLS Policies**: Enforce data access rules
4. **No Direct DB Access**: All operations go through Supabase API
5. **Type Safety**: Prevents SQL injection via query builder

## 11. Performance Optimizations

1. **Connection Pooling**: Supabase client manages connections
2. **Realtime Subscriptions**: Only subscribe when needed
3. **Query Filtering**: Filter on server, not client
4. **Pagination**: Use `.limit()` for large datasets
5. **Cleanup**: Remove subscriptions on unmount

## Summary

The application uses Supabase as a Backend-as-a-Service (BaaS):
- **REST API** for CRUD operations
- **Realtime** for live updates
- **Authentication** for user management
- **RLS** for security
- **TypeScript** for type safety

All database interactions are:
- **Type-safe** via TypeScript
- **Secure** via RLS policies
- **Real-time** via WebSocket subscriptions
- **Error-handled** with try/catch blocks

