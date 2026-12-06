// Teaching notes written for this site. Every source gets its own lesson page.
// `by` credits the origin in text only — no outbound links anywhere.
export const TEACH_A = {
  tour: {
    gist: 'Four sections of runnable exercises: basics, methods and interfaces, generics, concurrency.',
    teach: [
      'Values are copied on assignment. The first exercises let you mutate a receiver and watch nothing change — that is the value-semantics lesson in miniature.',
      'Interfaces are satisfied implicitly: `Stringer` asks for `String() string` and nothing declares intent. You will write a type that satisfies it without naming it.',
      'The concurrency section gives you goroutines and channels before you have patterns. Treat it as syntax; phase 04 here is where the semantics live.',
    ],
    check: 'Which tour section introduces type parameters, and what constraint does its exercise use?',
  },
  spec: {
    gist: 'The normative document — around a hundred pages that define the language you actually compile.',
    by: 'The Go authors',
    teach: [
      'Read §Assignability and §Method sets before debugging any interface error. Almost every "does not implement" message is one of those two sections.',
      '§Selectors, §Calls and §Order of evaluation explain why `f(g())` works only when g\u2019s results match f\u2019s parameters exactly.',
      'The spec deliberately leaves allocation, goroutine scheduling and map iteration order unspecified. Those live in the memory model, the runtime docs and the FAQ — not here.',
    ],
    check: 'Where are method sets defined, and why does *T implement more interfaces than T?',
  },
  effgo: {
    gist: 'The idiom layer: formatting, control flow, data, methods, interfaces, errors, concurrency.',
    by: 'The Go authors',
    teach: [
      'gofmt ended the formatting debate, so Effective Go spends its words on the decisions left over: naming, receiver choice, when to return an interface.',
      'Its control-flow chapter is the origin of "return early, indent less" — the guard-clause shape every mature Go file converges on.',
      'The concurrency section is short on purpose. It states the slogan, then warns you against applying it everywhere.',
    ],
    check: 'What does it say about package names and the word "util"?',
  },
  gbyexample: {
    gist: 'Around ninety annotated programs, each one runnable, each one about a single mechanism.',
    teach: [
      'Use it as a lookup rather than a curriculum: one page for select-with-timeout, one for worker pools, one for atomic counters.',
      'The programs are deliberately minimal and skip error paths; supplying those is your exercise.',
      'Type the examples rather than reading them. Half of them fail to compile until you import the right package.',
    ],
    check: 'Which example demonstrates select with a default branch?',
  },
  faq: {
    gist: 'The design Q&A: why no VM, why goroutines, why maps are not atomic, why no inheritance.',
    teach: [
      'It answers "why is X missing" with the constraint behind it, which is the useful form of the answer.',
      'It explains that the runtime is a library — GC, scheduler, stack growth — not a virtual machine. Your binary is native code plus that library.',
      'The concurrency answers (goroutines vs threads, closures in loops, more CPUs not helping) are worth reading before phase 04.',
    ],
    check: 'Why does Go not define map operations as atomic?',
  },
  codereview: {
    gist: 'The review comments reviewers actually quote: naming, errors, context, interfaces.',
    by: 'The Go authors',
    teach: [
      'Concrete rules, not taste: do not store contexts in structs, name error variables errX, do not panic for expected failures.',
      'Read it once, then keep it as a checklist when you review someone else\u2019s change. Most comments you will write are already on this page.',
      'It is also the fastest way to make your code reviewable: the reviewer stops arguing about style and starts reading the logic.',
    ],
    check: 'What is the guidance on putting a context.Context inside a struct?',
  },
  gopl: {
    gist: 'Donovan and Kernighan: the reference book. Language first, then runtime-shaped chapters.',
    by: 'Alan Donovan & Brian Kernighan',
    teach: [
      'Chapters 1\u20139 are the language, with unusual care around interfaces and goroutines. Chapters 10\u201313 cover packages, testing, reflection and unsafe.',
      'The interface chapter draws dynamic dispatch as a pair of pointers; you will remember that diagram the first time a typed nil bites you.',
      'Its exercises are the best in print. Do the slice and interface ones even if you think you know the material.',
    ],
    check: 'Which chapter covers reflection and unsafe?',
  },
  go101: {
    gist: 'Free, exhaustive notes on evaluation order, value semantics and memory layout.',
    by: 'Tapir Liu',
    teach: [
      'It goes deeper than most books on things the spec only implies: when a value is copied, when a pointer escapes, how defer evaluates its arguments.',
      'The embedding and method-set chapters resolve exactly the ambiguities that trip up newcomers arriving from class-based languages.',
      'It is opinionated and occasionally pedantic, which is what you want from a reference on semantics.',
    ],
    check: 'In what order are function arguments evaluated?',
  },
  lgt: {
    gist: 'Learn Go by writing tests first, from hello world through concurrency and reflection.',
    by: 'Chris James',
    teach: [
      'Every idea arrives as a failing test, which trains the habit of designing the API from the caller\u2019s side.',
      'Its concurrency chapter builds a blog aggregator with a bounded worker pool and cancellation — the same shape as the pool exercise in phase 04.',
      'You also learn to test: table tests, subtests, and the discipline of not testing implementation details.',
    ],
    check: 'How does the book make tests run in parallel?',
  },
  '100go': {
    gist: 'A catalogue of one hundred real mistakes, grouped by the part of the language they come from.',
    by: 'Teiva Harsanyi',
    teach: [
      'Slices and maps, control flow, strings, concurrency, error handling, testing, optimisation — each mistake has a short reproduction and a fix.',
      'The slice-aliasing and loop-variable entries alone repay the read. Both are reproduced in phases 01 and 04 here.',
      'Read it as a review checklist rather than front to back. Twenty entries a week is plenty.',
    ],
    check: 'Why can append mutate a slice that was passed by value?',
  },
  slices: {
    gist: 'The pointer/len/cap diagram, explained by the people who wrote it.',
    by: 'Andrew Gerrand',
    teach: [
      'append reallocates when len equals cap; until then it writes into the shared array, which is how two slices corrupt each other.',
      'Slicing shares the backing array, so `s[:n]` keeps the whole array alive for the collector.',
      'The fix when ownership is unclear is to copy explicitly: `append([]T(nil), s...)`.',
    ],
    check: 'What is the capacity of s[2:4] when cap(s) is 10?',
  },
  maps: {
    gist: 'Map semantics: iteration order, comma-ok, keys as sets, concurrency caveats.',
    by: 'Andrew Gerrand',
    teach: [
      'Iteration order is deliberately randomised. Code that depends on it is wrong even on the runs where it passes.',
      'Maps are not safe for concurrent writes; the runtime detects many of these and aborts with "concurrent map writes".',
      'The comma-ok form is how you distinguish a missing key from a zero value — the single most common map bug.',
    ],
    check: 'How do you test for key presence without a zero-value ambiguity?',
  },
  strings: {
    gist: 'Strings are bytes; ranging decodes runes. Three units of measurement in one type.',
    by: 'Rob Pike',
    teach: [
      'len(s) is bytes, s[i] is a byte, and `for range` yields rune start positions. Mixing them is the source of most Unicode bugs.',
      'Converting []byte to string copies unless the compiler can prove the bytes are never written again.',
      'Concatenating in a loop is quadratic; strings.Builder amortises to linear.',
    ],
    check: 'What does len("héllo") return, and why?',
  },
  reflection: {
    gist: 'How reflection sees the type system, stated as three laws.',
    by: 'Rob Pike',
    teach: [
      'A reflection value is a pair of type and value. Kind, Elem and Interface move you between the two halves.',
      'You cannot set a value unless it is addressable and exported — which is why every decoder needs a pointer.',
      'Almost all production reflection lives in encoding, validation and ORM-shaped libraries. Knowing it makes those libraries legible instead of magical.',
    ],
    check: 'Why does reflect.ValueOf(x).SetInt(1) panic?',
  },
  interfaces: {
    gist: 'Russ Cox on how interface values and itabs are laid out in memory.',
    by: 'Russ Cox',
    teach: [
      'An interface value is two words: a pointer to type information and a pointer to the data.',
      'Method calls go through the itab\u2019s function table, which is why dispatch is indirect and cannot be inlined.',
      'This is also why a typed nil is a non-nil interface: the type word is set, the data word is nil.',
    ],
    check: 'What does an itab cache, and when is it created?',
  },
  godata: {
    gist: 'Strings, slices, maps and interfaces as memory layouts.',
    by: 'Russ Cox',
    teach: [
      'A string header is {ptr, len}; a slice header is {ptr, len, cap}. Both are cheap to copy because they are three words at most.',
      'A map is a pointer to an hmap, so copying a map copies the pointer and both names observe every write.',
      'Knowing these four layouts makes escape analysis and GC behaviour predictable instead of mysterious.',
    ],
    check: 'Which Go types are reference-like despite value semantics?',
  },
  'intro-generics': {
    gist: 'Type parameters, constraints and type sets, from the team that shipped them.',
    by: 'The Go authors',
    teach: [
      'A constraint is an interface. `any` is the empty requirement, which is why a type parameter with it supports almost nothing.',
      'Union constraints like `~int | ~float64` describe underlying types, which is what lets a generic Sum compile for a named integer type.',
      'Generic code is monomorphised at compile time for the shapes it needs; it is not runtime dispatch.',
    ],
    check: 'What does the ~ token change about a constraint?',
  },
  'when-generics': {
    gist: 'The Go team\u2019s own answer to over-generalisation.',
    by: 'Ian Lance Taylor',
    teach: [
      'Use type parameters when the code is identical for several types; use interfaces when the behaviour varies.',
      'Do not generalise on the first use. Wait for the third concrete repetition, then extract.',
      'The failure mode is a library whose signatures are generic and whose bodies are `any` — all the cost, none of the safety.',
    ],
    check: 'What is the recommended trigger for introducing a type parameter?',
  },
  'errors-values': {
    gist: 'Error handling as control flow, not boilerplate.',
    by: 'Rob Pike',
    teach: [
      'Errors are ordinary values: compare them, wrap them, return them. `fmt.Errorf("load: %w", err)` keeps the chain intact.',
      'errors.Is walks the chain for identity; errors.As extracts a typed error. Both work across package boundaries, which is how a handler maps a storage error to 404 without importing storage.',
      'The essay also shows the erase pattern: a type that accumulates write errors so you can check once.',
    ],
    check: 'What breaks if you use %v instead of %w?',
  },
  'defer-panic': {
    gist: 'Deferred arguments are evaluated immediately; recovery is a boundary tool.',
    by: 'Andrew Gerrand',
    teach: [
      'Defer evaluates its arguments at the defer statement, then calls later. That is why `defer tx.Rollback()` captures the transaction you meant.',
      'Defers run LIFO per function. Three defers in one function run in reverse order at return.',
      'A panic in a goroutine you spawned kills the whole process unless that goroutine recovers. net/http recovers per request for exactly this reason.',
    ],
    check: 'In what order do deferred calls run?',
  },
  'json-blog': {
    gist: 'encoding/json from the authors: tags, streaming, custom marshalling.',
    by: 'The Go authors',
    teach: [
      'Struct tags control names and omission. `omitempty` drops zero values — including 0, false and empty strings, which surprises people who wanted "absent".',
      'json.Decoder streams and can DisallowUnknownFields; Unmarshal cannot. That difference matters for public APIs.',
      'Implement MarshalJSON on a type when the wire format and the domain type genuinely differ.',
    ],
    check: 'Why does omitempty sometimes hide a field you wanted to send?',
  },
  loopvar: {
    gist: 'Go 1.22 made loop variables per-iteration.',
    by: 'The Go team',
    teach: [
      'Before 1.22 every iteration shared one variable, so a goroutine captured the last value — the classic "all workers print 5" bug.',
      'The fix changed semantics for code that relied on sharing. The go.mod language version decides which rule your module compiles under.',
      'Understanding the old rule still matters: you will read code written before it, and some libraries pin older language versions.',
    ],
    check: 'How did the old loop-variable rule cause goroutine bugs?',
  },
  rangefunc: {
    gist: 'iter.Seq: push iterators you can use directly in a for range.',
    by: 'The Go team',
    teach: [
      'A range-over-func is a function taking a yield callback. Returning false from yield stops the iteration.',
      'This enables lazy sequences, early exit, and custom containers without materialising a slice.',
      'It also gives you a clean way to write "for each row" APIs that respect context cancellation.',
    ],
    check: 'What does returning false from yield do?',
  },
  swisstable: {
    gist: 'Go 1.24 maps: groups of eight, control bytes, SIMD-style probing.',
    by: 'The Go team',
    teach: [
      'Small maps use a single group; larger maps use a directory of groups, which improves locality of the probe.',
      'Group control bytes let the runtime test eight slots at once, cutting probe cost and memory overhead.',
      'Iteration order stays randomised, so none of this changes your code — only its constants.',
    ],
    check: 'What replaced the old bucket-chain probing?',
  },
  practicalgo: {
    gist: 'Dave Cheney on API design, naming and package boundaries.',
    by: 'Dave Cheney',
    teach: [
      'Accept interfaces, return structs. The consumer declares the interface it needs, which keeps the producer free to grow.',
      'Package names are part of the API: `http.Client` reads better than `client.HTTPClient`.',
      'Every exported identifier is a promise. The cheapest way to keep promises is to export less.',
    ],
    check: 'Why should the consumer, not the producer, declare an interface?',
  },
  gophercises: {
    gist: 'Graded build-it exercises: link parser, quiz game, URL shortener, and more.',
    by: 'Jon Calhoun',
    teach: [
      'Each exercise ships a starter repo and a solution video. The value is in finishing before you watch.',
      'They cover file IO, HTML parsing, HTTP servers, command-line flags and a little concurrency.',
      'Doing three of these is worth more than reading three books about syntax.',
    ],
    check: 'Which exercise first makes you parse HTML?',
  },
  'ultimate-go': {
    gist: 'Ardan Labs\u2019 long-form course on semantics, scheduling and profiling.',
    by: 'Ardan Labs',
    teach: [
      'It starts at data semantics and stack versus heap, then moves to the scheduler and profiling.',
      'Its labs (escape analysis with -gcflags, pprof walks) mirror the drills in phases 01 and 05 here.',
      'The framing is "mechanical sympathy": understand the machine well enough to predict the cost of a line of Go.',
    ],
    check: 'What does the course call the layer between your code and the hardware?',
  },
  learnconcurrency: {
    gist: 'The official ordered path through the concurrency material.',
    by: 'The Go wiki',
    teach: [
      'Beginner tier: Effective Go, the spec\u2019s channel sections, the tour. Intermediate: pipelines, context, the race detector.',
      'Advanced tier: scheduler internals, channel implementation, lock-free structures.',
      'Use it to check that you did not skip the memory model before the patterns.',
    ],
    check: 'Which document does it list for happens-before rules?',
  },
  pipelines: {
    gist: 'Stage composition and cancellation, from the Go blog.',
    by: 'Sameer Ajmani',
    teach: [
      'Each stage reads a channel, writes a channel, and closes its output. Closing is the sender\u2019s job, always.',
      'Fan-out multiplies workers; fan-in merges them. Cancellation flows from the context, not from closing inputs.',
      'The essay ends with the subtle bug: a stage that leaks when the downstream stops reading.',
    ],
    check: 'Why does each stage close only its own output channel?',
  },
  'context-blog': {
    gist: 'Deadlines, cancellation and request-scoped values.',
    by: 'Sameer Ajmani',
    teach: [
      'A context is a tree. Cancelling a parent cancels every child; deadlines shrink as they travel.',
      'Values are for request-scoped data — trace IDs, tenant, auth subject — never for optional parameters.',
      'Cancellation is cooperative: a goroutine must select on Done or pass the context to something that does.',
    ],
    check: 'What happens to child contexts when the parent is cancelled?',
  },
  'context-structs': {
    gist: 'Why context is a parameter and not a field.',
    by: 'Jean de Klerk & Matt T. Proud',
    teach: [
      'Storing a context in a struct hides the lifetime from the caller and makes cancellation implicit.',
      'The escape hatch is an interface wrapper: a method that takes ctx and calls the stored context\u2019s methods with it.',
      'If a dependency forces a stored context, wrap it at the boundary rather than leaking the design into your API.',
    ],
    check: 'What is the recommended workaround when an interface requires a stored context?',
  },
  race: {
    gist: 'The race detector: how it works and when to run it.',
    by: 'The Go team',
    teach: [
      'It instruments memory accesses and tracks happens-before; a report names both conflicting stacks.',
      'It only finds races it observes, so run it under realistic concurrent tests in CI, not once on your laptop.',
      'The detector is not a proof of correctness — it is a very good bug finder with a 5\u201320x cost.',
    ],
    check: 'Why does a clean -race run not prove the absence of races?',
  },
  sharemem: {
    gist: 'Channels as ownership transfer, built step by step in a codelab.',
    by: 'Andrew Gerrand',
    teach: [
      'The codelab rewrites a shared-state program to pass values over a channel. The mutex disappears because ownership moved.',
      'It also shows the limit of the slogan: reference counting is still clearer with a mutex around an integer.',
      'The real lesson is confinement — if only one goroutine can reach the value, you need no lock at all.',
    ],
    check: 'When does the codelab say a mutex is the better tool?',
  },
  memmodel: {
    gist: 'The only guarantee you have about cross-goroutine visibility.',
    by: 'The Go team',
    teach: [
      'Without synchronisation, a read may never observe a write. Channel operations, mutexes, atomics and Once establish happens-before.',
      'The advice at the top is the whole document: don\u2019t be clever.',
      'If you need to consult this document to justify code, replace the code with a mutex.',
    ],
    check: 'Which operations establish happens-before in Go?',
  },
  csp: {
    gist: 'Hoare\u2019s 1978 paper: processes, input/output commands, guarded alternatives.',
    by: 'C. A. R. Hoare',
    teach: [
      'CSP models concurrency as processes communicating through named channels instead of shared memory.',
      'Guarded commands with input and output guards are exactly select: whichever guard can proceed runs, nondeterministically.',
      'Repetition with guards gives you the loop-with-select shape you write every day in Go.',
    ],
    check: 'Which Go construct corresponds to a guarded alternative?',
  },
  'pike-concurrency': {
    gist: 'Generators, fan-in, select, and lexical confinement.',
    by: 'Rob Pike',
    teach: [
      'The generator pattern returns a channel from a function that owns a goroutine and closes on return.',
      'Fan-in is a single goroutine selecting over many inputs; the shape generalises to any merge.',
      'Confinement: keep a variable inside one goroutine and no lock is needed. The talk calls this the most powerful idea in the deck.',
    ],
    check: 'What is lexical confinement?',
  },
  'pike-advanced': {
    gist: 'Daisy chains, chat roulette, and why nil channels are useful.',
    by: 'Rob Pike',
    teach: [
      'A nil channel blocks forever, which lets you disable a select case dynamically without a boolean flag.',
      'The chat example hands a channel between goroutines as ownership moves — a pattern you can reuse for connection handoff.',
      'The daisy chain shows how to build a pipeline of unknown length with a bounded number of goroutines.',
    ],
    check: 'Why is a nil channel useful inside a select?',
  },
  'channels-internals': {
    gist: 'hchan: ring buffer, sendq, recvq, sudog. What a blocked send really costs.',
    by: 'Kavya Joshi',
    teach: [
      'A buffered channel is a ring buffer plus two wait queues. A blocked sender is parked as a sudog.',
      'A direct handoff copies the value from sender to receiver without touching the buffer, which is why unbuffered channels can be fast.',
      'Every blocking operation is a scheduler event: the goroutine is parked and the P moves on to other work.',
    ],
    check: 'What is a sudog?',
  },
  'concurrency-in-go': {
    gist: 'Patterns, plus a catalogue of the shapes that leak.',
    by: 'Katherine Cox-Buday',
    teach: [
      'Covers confinement, for-select loops, or-channels, pipelines, heartbeats and rate limiting.',
      'The leak taxonomy is the most practical part: goroutines blocked on send, on receive, or on a nil channel.',
      'Its advice on error propagation in pipelines is the missing chapter most Go concurrency tutorials never write.',
    ],
    check: 'Name three ways a goroutine can leak.',
  },
  'sync-pkg': {
    gist: 'Mutex, RWMutex, WaitGroup, Once, Pool, Map.',
    by: 'The Go standard library',
    teach: [
      'sync.Mutex must not be copied. Embedding it in a struct that gets copied by value is a bug vet catches for you.',
      'sync.Pool is per-P and cleared by GC. It reduces allocation churn, not cache lifetime — never store anything that must survive.',
      'sync.Map is for specific access patterns (write once, read many); a plain map with a mutex is usually faster and clearer.',
    ],
    check: 'Why must a struct containing a Mutex not be copied?',
  },
  'atomic-pkg': {
    gist: 'Typed atomics, CAS loops, and the ordering they guarantee.',
    by: 'The Go standard library',
    teach: [
      'atomic.Int64 wraps the old function API with a type; CompareAndSwap implements lock-free updates.',
      'Atomics give ordering and indivisibility per operation, but no mutual exclusion. Composite invariants still need a mutex.',
      'Use atomics for counters and flags, not for protecting a data structure.',
    ],
    check: 'When do you need a CAS loop instead of Add?',
  },
  errgroup: {
    gist: 'Run N things, cancel the rest on the first failure.',
    by: 'golang.org/x/sync',
    teach: [
      'errgroup.WithContext returns a derived context cancelled when any task fails or Wait returns.',
      'SetLimit bounds concurrency without a separate semaphore — the standard shape for fan-out with a budget.',
      'Only the first error is returned; the rest are discarded by design.',
    ],
    check: 'Which context do the tasks receive, and when is it cancelled?',
  },
  singleflight: {
    gist: 'Collapse duplicate in-flight work into one call.',
    by: 'golang.org/x/sync',
    teach: [
      'Concurrent callers with the same key share one result; the others wait and receive the same value.',
      'It solves cache stampedes and thundering herds, not cache invalidation.',
      'Shared results are shared references: if callers mutate the returned slice, they corrupt each other.',
    ],
    check: 'What happens to the second caller asking for the same key?',
  },
  semaphore: {
    gist: 'Weighted, context-aware semaphores.',
    by: 'golang.org/x/sync',
    teach: [
      'Acquire takes a weight and a context; Release must match the weight you acquired.',
      'Use it to bound concurrency per dependency, separate from per-tenant rate limits at the boundary.',
      'Unlike a buffered channel, it supports weights, which is how you model "this query costs 4 units".',
    ],
    check: 'What happens if Acquire\u2019s context is cancelled while waiting?',
  },
}
