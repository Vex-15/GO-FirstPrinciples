// The curriculum. Phases -> lessons -> ordered reading, mental models, code, drills.
// `read` entries are ids from resources.js.
export const PHASES = [
  {
    id: 'orientation',
    num: '00',
    title: 'Orientation',
    tagline: 'Learn what the language refuses to give you, and why that is the feature.',
    weeks: '3–5 days',
    accent: 'cyan',
    premise:
      'Go is small on purpose. Before syntax, install the mental model: a compiled language with a runtime that schedules your goroutines and collects your garbage, that values legibility over cleverness, and whose compiler is fast enough that you stop thinking about it.',
    build: 'A 200-line CLI that reads a file, counts things, and prints a table.',
    lessons: [
      {
        id: 'what-go-optimizes',
        title: 'What Go is optimizing for',
        minutes: 45,
        ideas: [
          'Three constraints drive every design decision: fast compilation, readable code, and first-class concurrency. When a feature would compromise one of them, Go leaves it out (no inheritance, no exceptions, no operator overloading, no macros).',
          'Go compiles ahead of time to native code, but still ships a runtime library in every binary: scheduler, garbage collector, stack growth, netpoller. It is libc-shaped, not JVM-shaped.',
          'Read code more than you write it. That is why the language has one loop, one error idiom, and gofmt. Style arguments were settled so review can be about substance.',
        ],
        read: ['faq', 'effgo', 'gopl'],
        exercise:
          'Write the same 40-line program in Go and in a language you know well. Then delete every line that exists only to satisfy a type system or a framework. That difference is the design.',
        checkpoint: [
          'Why does Go not have exceptions, and what replaces them?',
          'What does "the runtime is part of the binary" change about deployment?',
        ],
      },
      {
        id: 'cost-model',
        title: 'The cost model you must internalize',
        minutes: 50,
        ideas: [
          'Assignment copies. A struct assignment is a memcpy; passing a large struct by value is a memcpy. Pointers are how you opt out — and every pointer is a potential heap allocation.',
          'Three costs dominate real Go programs: allocation (GC pressure), interface dispatch (indirection that blocks inlining), and syscalls (goroutine parking). Everything else is noise until measured.',
          'The compiler is not magic. It inlines small functions, devirtualizes some interfaces, and allocates on the stack only when it can prove the value does not escape.',
        ],
        read: ['godata', 'perfbook', 'spec'],
        exercise:
          'Take a struct with 8 mixed fields. Print unsafe.Sizeof and unsafe.Offsetof for each. Reorder the fields to minimize padding. Explain the new number.',
        checkpoint: [
          'What is the difference between a slice value and its backing array?',
          'Why can a pointer to a local variable survive the function that created it?',
        ],
      },
      {
        id: 'toolchain',
        title: 'One binary to rule the workflow',
        minutes: 40,
        ideas: [
          'go build, go test, go vet, go fmt, go mod, go doc, go generate are the same program. There is no build system file to maintain beyond go.mod.',
          'Modules are the dependency unit and the version unit. Minimum version selection means your build is reproducible without a lockfile war: go.sum pins content hashes, go.mod states minimums.',
          'gopls (language server), dlv (debugger), staticcheck (deeper vet), and gofumpt (stricter formatting) are the four tools worth installing on day one.',
        ],
        code: {
          file: 'go.mod',
          body: `module example.com/ledger

go 1.24

require (
	github.com/jackc/pgx/v5 v5.7.1
	golang.org/x/sync v0.10.0
)`,
        },
        read: ['modules', 'layout', 'codereview'],
        exercise:
          'Create a module, add a dependency, then read its entry in go.sum. Run go mod why -m <module>. Explain what MVS chose and why.',
        checkpoint: [
          'What does go.sum actually guarantee?',
          'When is internal/ the right directory?',
        ],
      },
    ],
  },
  {
    id: 'values',
    num: '01',
    title: 'Values, Types & Memory',
    tagline: 'Go has value semantics. Almost every surprising bug is a violation of that sentence.',
    weeks: '1–2 weeks',
    accent: 'cyan',
    premise:
      'You cannot reason about performance or correctness in Go without knowing what is copied, what is shared, and what lives on the heap. This phase is the foundation the rest of the curriculum stands on.',
    build: 'A struct-packing explorer plus a slice-aliasing test suite that documents every trap.',
    lessons: [
      {
        id: 'value-semantics',
        title: 'Values, not references',
        minutes: 55,
        ideas: [
          'Assignment, argument passing, and range all copy. There is no "object identity" for structs. If you want sharing, be explicit with a pointer.',
          'Method receivers follow the same rule: a value receiver works on a copy, so mutating it is a no-op that the compiler may or may not catch. A pointer receiver means "this method may mutate".',
          'Only four things in Go are reference-like: slices, maps, channels, and pointers. Strings are an immutable header. Learn the header layouts and the confusion evaporates.',
        ],
        code: {
          file: 'values.go',
          body: `type Account struct {
	ID      int64
	Balance int64
}

func (a Account) DepositBad(n int64) { a.Balance += n }   // no effect: copy
func (a *Account) DepositGood(n int64) { a.Balance += n } // mutates

func main() {
	a := Account{ID: 1, Balance: 100}
	a.DepositBad(50)
	fmt.Println(a.Balance) // 100
	a.DepositGood(50)
	fmt.Println(a.Balance) // 150
}`,
        },
        read: ['go101', 'tour', 'effgo'],
        exercise:
          'Write a type with a value-receiver method that appends to a slice field. Call it and explain, with a diagram, why the caller sometimes sees the change and sometimes does not.',
        checkpoint: ['Which of the four reference-like types can be compared with ==?', 'Why does go vet warn about a value receiver on a type with a sync.Mutex?'],
      },
      {
        id: 'layout',
        title: 'Struct layout, padding, and the real cost of a field',
        minutes: 50,
        ideas: [
          'Fields are laid out in declaration order with alignment padding. Putting a bool before an int64 wastes 7 bytes; putting three bools together costs 3.',
          'A pointer field costs 8 bytes plus an indirection plus a GC scan. A string costs 16 bytes. Slices cost 24. Maps and channels are pointers to runtime structures.',
          'Cache lines are 64 bytes. Hot fields should be together; a struct that is copied frequently should be small. This is where "make it fast" usually starts.',
        ],
        code: {
          file: 'layout.go',
          body: `type Bad struct {
	Flag  bool    // 1 byte + 7 padding
	Count int64   // 8
	ID    int32   // 4 + 4 padding
	Small bool    // 1 + 7 padding
}
// unsafe.Sizeof(Bad{}) == 40

type Good struct {
	Count int64
	ID    int32
	Flag  bool
	Small bool
}
// unsafe.Sizeof(Good{}) == 16`,
        },
        read: ['godata', 'perfbook'],
        exercise:
          'Build a small program that allocates 10 million of each struct type and reports runtime.MemStats.TotalAlloc for both. Confirm the theory with a number.',
        checkpoint: ['How many bytes is a slice header?', 'Why can reordering fields change a benchmark by 30%?'],
      },
      {
        id: 'slices-maps-strings',
        title: 'Slices, maps, strings: the three headers that bite',
        minutes: 70,
        ideas: [
          'A slice is {ptr, len, cap}. append may reallocate and detach; two slices sharing an array see each other\u2019s writes. This is aliasing, and it is the #1 source of "impossible" bugs.',
          'A map is a pointer to an hmap. Iteration order is randomized deliberately, maps are not safe for concurrent writes, and since Go 1.24 they use Swiss-table groups for faster lookups.',
          'A string is {ptr, len} of immutable bytes, conventionally UTF-8. len(s) is bytes, ranging decodes runes, indexing gives bytes. Converting []byte to string allocates unless the compiler can prove otherwise.',
        ],
        code: {
          file: 'aliasing.go',
          body: `base := make([]int, 0, 4)
base = append(base, 1, 2, 3)

a := base[:2]
b := append(a, 99) // cap(a) == 4, so this writes into base's array

fmt.Println(base) // [1 2 99]
fmt.Println(b)    // [1 2 99]

// The fix when ownership is ambiguous:
c := append([]int(nil), a...)
c = append(c, 99) // now base is untouched`,
        },
        read: ['slices', 'maps', 'strings', 'swisstable'],
        exercise:
          'Write a function Filter(in []T, keep func(T) bool) []T that returns a sub-slice. Then document, in a test, exactly when the caller\u2019s slice is mutated.',
        checkpoint: [
          'Why does append sometimes mutate the input slice and sometimes not?',
          'What does ranging a string yield, and what does indexing it yield?',
        ],
      },
      {
        id: 'escape',
        title: 'Stack, heap, and escape analysis',
        minutes: 55,
        ideas: [
          'The stack is cheap: allocation is a pointer bump, deallocation is a return. The heap is expensive: allocation, GC marking, and eventual sweep.',
          'A value escapes when its address outlives the frame (returned pointer, stored in a global, captured by a goroutine, put in an interface) or when its size is not statically known.',
          'go build -gcflags=\'-m -m\' prints the compiler\u2019s reasoning. Learn to read "moved to heap: x" and then decide whether you care. Most of the time you should not — until a profile says so.',
        ],
        code: {
          file: 'escape.sh',
          body: `# what allocates?
go build -gcflags='-m' ./...

# with inlining decisions
go build -gcflags='-m -m' ./...

# allocation counts per benchmark
go test -bench=. -benchmem -run=^$`,
        },
        read: ['escape-src', 'diagnostics', 'gopl'],
        exercise:
          'Take a JSON handler that builds a map[string]any. Rewrite it to decode into a typed struct and compare allocations with -benchmem.',
        checkpoint: ['Name three ways a value escapes.', 'Does returning a large struct allocate? Does returning its address?'],
      },
    ],
  },
  {
    id: 'abstraction',
    num: '02',
    title: 'Abstraction: Methods, Interfaces, Generics',
    tagline: 'Composition over inheritance, interfaces at the consumer, generics as a last resort.',
    weeks: '2 weeks',
    accent: 'violet',
    premise:
      'Go has no classes. It has types with methods, embedding for composition, and interfaces satisfied implicitly. Interfaces are the load-bearing abstraction of the entire ecosystem — including net/http, io, and database/sql. This phase makes them a tool you control rather than a tax you pay.',
    build: 'A file-store abstraction with two implementations (memory, S3-shaped), plus a generic event bus.',
    lessons: [
      {
        id: 'methods-embedding',
        title: 'Methods, embedding, and the end of inheritance',
        minutes: 45,
        ideas: [
          'Embedding promotes methods and fields; it is composition with sugar, not a subtype relation. An embedded type\u2019s methods are in the outer method set, but the outer type is not assignable to the inner type.',
          'Method sets decide interface satisfaction: T has value-receiver methods; *T has both. That is why a *bytes.Buffer satisfies io.Writer and a bytes.Buffer does not.',
          'Prefer named fields over embedding unless you actually want promotion in the public API. Embedding leaks methods you may not want to promise.',
        ],
        read: ['effgo', 'gopl', 'codereview'],
        exercise:
          'Build a Logger struct that embeds *slog.Logger plus a request ID field. Then show why embedding the logger makes your type satisfy every interface slog.Logger satisfies, and decide if you want that.',
        checkpoint: ['Why does *T implement more interfaces than T?', 'When does embedding become accidental API surface?'],
      },
      {
        id: 'interfaces-internals',
        title: 'An interface is two words',
        minutes: 55,
        ideas: [
          'An interface value is {type pointer, data pointer}. An empty interface is just the data pointer plus a type word; a non-empty interface points at an itab holding the method table.',
          'Dispatch is indirect: no inlining, and it defeats some optimizations. It is still cheap — a few nanoseconds — but in a hot loop over millions of items it shows up.',
          'The typed-nil trap: var w io.Writer = (*bytes.Buffer)(nil) makes w != nil true. The interface is non-nil because its type word is set.',
        ],
        code: {
          file: 'typednil.go',
          body: `func bad() error {
	var err *MyError // nil pointer
	return err       // interface{type:*MyError, data:nil} -> err != nil
}

func good() error {
	return nil // interface{type:nil, data:nil} -> err == nil
}

// Rule: never return a typed nil as an interface.
// If you must, check "err != nil" at the source, not at the call site.`,
        },
        read: ['interfaces', 'godata', 'reflection'],
        exercise:
          'Write a test that proves a (*bytes.Buffer)(nil) assigned to io.Writer is non-nil. Then find a real function in a repo you like that returns a concrete error pointer.',
        checkpoint: ['What is an itab, and when is it created?', 'Why is a typed nil interface non-nil?'],
      },
      {
        id: 'interface-design',
        title: 'Design interfaces at the point of use',
        minutes: 50,
        ideas: [
          'Accept interfaces, return structs. The consumer declares the smallest interface it needs; the producer returns a concrete type so callers keep all its methods.',
          'Small interfaces compose: io.Reader + io.Writer + io.Closer. One-method interfaces are the norm in the standard library for a reason.',
          'Do not define an interface before you have two implementations or a test double that genuinely needs one. Speculative interfaces are the most common over-engineering in Go.',
        ],
        code: {
          file: 'ports.go',
          body: `// package app declares what it needs — not what the adapter provides.
package app

type BlobStore interface {
	Get(ctx context.Context, key string) ([]byte, error)
	Put(ctx context.Context, key string, data []byte) error
}

type Uploader struct {
	store BlobStore
	log   *slog.Logger
}

func NewUploader(s BlobStore, l *slog.Logger) *Uploader {
	return &Uploader{store: s, log: l}
}`,
        },
        read: ['practicalgo', 'codereview', 'gopl'],
        exercise:
          'Take a service with a 12-method repository interface. Split it into the three interfaces its callers actually use. Delete the rest; note what broke — usually nothing.',
        checkpoint: ['Why does the standard library put interfaces in the consuming package?', 'What is the cost of a speculative interface?'],
      },
      {
        id: 'generics',
        title: 'Generics without framework brain',
        minutes: 55,
        ideas: [
          'Type parameters buy you type safety over a container or a pure function on a type set. They do not buy you polymorphism with behavior — that is still interfaces.',
          'Constraints are interfaces with type sets: ~int | ~string means "underlying type". Comparable, cmp.Ordered, and custom unions cover most cases.',
          'The rule of thumb: write the function concretely first. If you find yourself writing it a third time for a third type, generalize. Generic frameworks are how Go codebases become unreadable.',
        ],
        code: {
          file: 'generics.go',
          body: `func Map[T, U any](in []T, f func(T) U) []U {
	out := make([]U, 0, len(in))
	for _, v := range in {
		out = append(out, f(v))
	}
	return out
}

type Number interface{ ~int | ~int64 | ~float64 }

func Sum[T Number](xs []T) T {
	var total T
	for _, x := range xs {
		total += x
	}
	return total
}`,
        },
        read: ['intro-generics', 'when-generics', 'spec'],
        exercise:
          'Write a generic Cache[K comparable, V any] with TTL. Then write the same thing with a single concrete key type and compare the call sites. Decide honestly which reads better.',
        checkpoint: ['What does the ~ in a constraint allow?', 'When do generics make an API worse?'],
      },
    ],
  },
  {
    id: 'errors',
    num: '03',
    title: 'Errors & Program Shape',
    tagline: 'Error handling is the control flow of a networked program. Write it like it matters.',
    weeks: '1 week',
    accent: 'amber',
    premise:
      'Backend code is mostly error paths. Go makes you look at them, which is the point. This phase covers the error vocabulary, the panic boundary, and how to shape packages so failures stay local.',
    build: 'An error taxonomy for an HTTP service: sentinel, typed, wrapped, and mapped to status codes.',
    lessons: [
      {
        id: 'error-values',
        title: 'Errors are values, and context is data',
        minutes: 50,
        ideas: [
          'Three tools: sentinel errors (var ErrNotFound = errors.New(...)) for identity, typed errors for carrying data, and wrapping with %w to preserve the chain.',
          'errors.Is walks the chain for identity, errors.As extracts a typed error. Both work across layers — which is how a handler can map a storage error to 404 without importing the storage package.',
          'Add context where the error crosses a boundary, not at every line. fmt.Errorf("load account %d: %w", id, err) is the right granularity.',
        ],
        code: {
          file: 'errors.go',
          body: `var ErrNotFound = errors.New("not found")

type ValidationError struct {
	Field string
	Rule  string
}

func (e *ValidationError) Error() string {
	return fmt.Sprintf("%s failed rule %s", e.Field, e.Rule)
}

func (s *Store) Get(ctx context.Context, id int64) (*Account, error) {
	row := s.db.QueryRowContext(ctx, "select ...", id)
	var a Account
	if err := row.Scan(&a.ID, &a.Balance); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, fmt.Errorf("account %d: %w", id, ErrNotFound)
		}
		return nil, fmt.Errorf("scan account %d: %w", id, err)
	}
	return &a, nil
}`,
        },
        read: ['errors-values', 'gopl', 'codereview'],
        exercise:
          'Design the error set for a payments API. For each error decide: sentinel, typed, or opaque. Then write the single function that maps them to HTTP status codes.',
        checkpoint: ['What does %w preserve that %v does not?', 'Why should a handler not import the database package to check an error?'],
      },
      {
        id: 'panic-boundary',
        title: 'Panic is for programmer error; recover is a server boundary',
        minutes: 40,
        ideas: [
          'Panic means the program is in an unknown state: nil dereference, index out of range, failed assertion. Do not use it for expected failures.',
          'A panic in a goroutine you spawned kills the whole process unless that goroutine recovers. Every long-lived goroutine needs a recovery boundary, and net/http already gives you one per request.',
          'Recover, log with a stack, return 500, keep serving. Never swallow the panic silently: that converts a crash into corruption.',
        ],
        code: {
          file: 'recover.go',
          body: `func Recover(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if v := recover(); v != nil {
				slog.ErrorContext(r.Context(), "panic",
					"value", v, "stack", string(debug.Stack()))
				http.Error(w, "internal error", http.StatusInternalServerError)
			}
		}()
		next.ServeHTTP(w, r)
	})
}`,
        },
        read: ['defer-panic', 'effgo'],
        exercise:
          'Write a worker goroutine with a recover that reports the panic to an error channel, and prove with a test that the process survives.',
        checkpoint: ['Which panics are recoverable and which are not?', 'Why is a recover inside a goroutine you forgot to spawn useless?'],
      },
      {
        id: 'package-shape',
        title: 'Package shape and dependency direction',
        minutes: 45,
        ideas: [
          'Dependencies point inward: adapters (http, postgres, redis) depend on the domain, never the reverse. internal/ enforces it at the module boundary.',
          'Name packages for what they provide, not what they contain: "billing", not "models", "utils", "helpers". If you cannot name it, the boundary is wrong.',
          'The options pattern (func(*Config)) beats a 12-argument constructor. Keep it unexported-option-shaped unless you are writing a library for other teams.',
        ],
        code: {
          file: 'cmd/api/main.go',
          body: `// cmd/api wires dependencies; internal/ holds behavior.
//
// cmd/api/main.go
// internal/account/     domain + use cases
// internal/account/pg   postgres adapter
// internal/account/http adapter
// internal/platform/    logging, config, telemetry
//
// Wiring lives in exactly one place, at the edge.`,
        },
        read: ['layout', 'practicalgo', 'codereview'],
        exercise:
          'Draw your current project as a dependency graph. Find every import that points outward. Move it behind an interface declared in the inner package.',
        checkpoint: ['Why is a shared "models" package usually a mistake?', 'What does internal/ prevent?'],
      },
    ],
  },
  {
    id: 'concurrency',
    num: '04',
    title: 'Concurrency',
    tagline: 'Cheap threads, expensive mistakes. Channels are structure, not just plumbing.',
    weeks: '2–3 weeks',
    accent: 'green',
    premise:
      'Go gives every program a scheduler and a two-word way to start a thread. That power is the language\u2019s identity and its most common source of production incidents. Learn the primitives, then the patterns, then the proofs.',
    build: 'A bounded worker pool with cancellation, backpressure, and a leak test that proves clean shutdown.',
    lessons: [
      {
        id: 'goroutines',
        title: 'Goroutines are cheap, not free',
        minutes: 50,
        ideas: [
          'A goroutine starts at ~2KB of stack and grows by copying. You can have hundreds of thousands; you cannot afford a million blocked on nothing.',
          'go f() returns immediately. There is no handle and no join — that is what channels and WaitGroups are for. Ownership of the lifetime is your job.',
          'A goroutine blocked forever on a channel send holds its stack and any references in it. That is a memory leak with a stack trace.',
        ],
        code: {
          file: 'leak.go',
          body: `// leaked: nobody can receive, goroutine parks forever
func leak() {
	ch := make(chan int) // unbuffered
	go func() { ch <- 1 }()
	// return without receiving
}

// fixed: buffer it, or give the sender an exit
func noLeak(ctx context.Context) {
	ch := make(chan int, 1)
	go func() {
		select {
		case ch <- 1:
		case <-ctx.Done():
		}
	}()
}`,
        },
        read: ['learnconcurrency', 'gopl', 'concurrency-in-go'],
        exercise:
          'Use runtime.NumGoroutine before and after a function to prove it leaks. Then fix it and prove zero growth over 10k calls.',
        checkpoint: ['What is the initial goroutine stack size?', 'Why does an unbuffered send block?'],
      },
      {
        id: 'channels',
        title: 'Channel semantics you must be able to recite',
        minutes: 60,
        ideas: [
          'Unbuffered = rendezvous: send and receive complete together. Buffered = queue of size cap. Selecting on a channel moves a goroutine between run queues — that is the whole cost model.',
          'Closing means "no more values", not "I am done using this". Only the sender closes. Receiving from a closed channel returns zero values immediately; sending panics.',
          'Directional types (chan<-, <-chan) document ownership. A nil channel blocks forever, which is a feature: it disables a select case.',
        ],
        read: ['channels-internals', 'spec', 'gbyexample'],
        exercise:
          'Implement a semaphore with a buffered channel and compare its behaviour with golang.org/x/sync/semaphore under context cancellation.',
        checkpoint: ['What happens when you receive from a closed channel?', 'Why is closing a channel from the receiver wrong?'],
      },
      {
        id: 'context',
        title: 'select, context, and cancellation as a tree',
        minutes: 60,
        ideas: [
          'Context carries a deadline, a cancellation signal, and request-scoped values. It is the first parameter of any function that does I/O. Never store it in a struct.',
          'Cancellation propagates down and is cooperative: a goroutine must select on ctx.Done() or pass ctx to something that does. A blocked syscall without context cannot be cancelled.',
          'errgroup.WithContext gives you the standard shape: N tasks, first error cancels the rest, Wait returns that error. Use it instead of hand-rolled WaitGroups for fallible work.',
        ],
        code: {
          file: 'errgroup.go',
          body: `g, ctx := errgroup.WithContext(ctx)
g.SetLimit(8) // bounded concurrency

for _, id := range ids {
	id := id
	g.Go(func() error {
		return enrich(ctx, id)
	})
}

if err := g.Wait(); err != nil {
	return fmt.Errorf("enrich: %w", err)
}`,
        },
        read: ['context-blog', 'context-structs', 'errgroup', 'pipelines'],
        exercise:
          'Build a handler that fans out to three downstreams with a 200ms budget. When one is slow, the request must fail fast and the other two must stop working immediately.',
        checkpoint: ['What does context.WithValue do to a request?', 'Why does cancellation require cooperation?'],
      },
      {
        id: 'patterns',
        title: 'Patterns that survive production',
        minutes: 75,
        ideas: [
          'Pipeline: stages connected by channels, each closing its output. Fan-out/fan-in for parallelism. or-done to unify cancellation. tee to duplicate a stream.',
          'Backpressure is the pattern that matters most: bound the queue, bound the workers, and let producers block. An unbounded queue converts load into memory and then into a crash.',
          'Rate limiting belongs at the boundary (token bucket per tenant), concurrency limiting at the dependency (semaphore per downstream). They solve different failures.',
        ],
        code: {
          file: 'pool.go',
          body: `type Pool struct {
	jobs   <-chan Job
	limit  chan struct{} // buffered: concurrency budget
	wg     sync.WaitGroup
	lost   atomic.Int64
}

func (p *Pool) Run(ctx context.Context) {
	for {
		select {
		case <-ctx.Done():
			p.wg.Wait()
			return
		case job, ok := <-p.jobs:
			if !ok {
				p.wg.Wait()
				return
			}
			select {
			case p.limit <- struct{}{}:
			case <-ctx.Done():
				return
			}
			p.wg.Add(1)
			go func() {
				defer p.wg.Done()
				defer func() { <-p.limit }()
				p.handle(ctx, job)
			}()
		}
	}
}`,
        },
        read: ['pipelines', 'pike-concurrency', 'pike-advanced', 'semaphore'],
        exercise:
          'Write a pipeline: read lines → parse → enrich with a 3-worker fan-out → write. Add a SIGINT cancel and prove in a test that it exits in under 100ms.',
        checkpoint: ['Why does each pipeline stage own closing its output channel?', 'What failure does an unbounded worker pool hide?'],
      },
      {
        id: 'memory-model',
        title: 'Races, happens-before, and proving it',
        minutes: 55,
        ideas: [
          'The memory model only guarantees visibility across goroutines through synchronization: channel ops, mutexes, atomics, WaitGroup, Once. Without one, a write may never be seen.',
          'A data race is two accesses to the same memory, one a write, without synchronization. -race detects these at runtime using happens-before tracking. It is not a proof, but it finds most real bugs.',
          'Do not be clever. If you need to read the memory model document to justify your code, replace it with a mutex.',
        ],
        code: {
          file: 'race_test.go',
          body: `func TestConcurrentMap(t *testing.T) {
	m := map[int]int{}
	var wg sync.WaitGroup
	for i := 0; i < 2; i++ {
		wg.Add(1)
		go func() { defer wg.Done(); m[1]++ }() // fatal under -race
	}
	wg.Wait()
}
// go test -race ./...   -> DATA RACE report with both stacks`,
        },
        read: ['memmodel', 'race', 'atomic-pkg', 'sync-pkg'],
        exercise:
          'Write a double-checked-locking cache, run it under -race, and watch it fail. Then rewrite it with sync.Once and prove it passes 1000 iterations.',
        checkpoint: ['Which operations establish happens-before?', 'Why is -race in CI non-negotiable for a concurrent service?'],
      },
    ],
  },
  {
    id: 'runtime',
    num: '05',
    title: 'Runtime & Performance',
    tagline: 'You cannot tune what you do not understand. Then you cannot tune what you do not measure.',
    weeks: '2 weeks',
    accent: 'violet',
    premise:
      'Every Go binary ships a goroutine scheduler, a concurrent garbage collector, and a network poller. Knowing their algorithms is what separates "it compiles" from "it holds 50k connections at p99 40ms".',
    build: 'A benchmark suite plus a pprof walkthrough of a deliberately inefficient service, tuned to a measured improvement.',
    lessons: [
      {
        id: 'gmp',
        title: 'The GMP scheduler',
        minutes: 70,
        ideas: [
          'G = goroutine, M = OS thread, P = processor (a scheduling context). GOMAXPROCS Ps exist; an M must hold a P to run Go code. Blocking on a syscall detaches the P so another M can use it.',
          'Each P has a local run queue (256 slots) and there is one global queue. findRunnable tries local, then global, then work-stealing from other Ps, then the netpoller, then parks the M.',
          'sysmon is a background thread with no P: it retakes Ps from syscalls, forces preemption of goroutines running over 10ms, and triggers GC when idle.',
        ],
        read: ['hacking', 'scheddoc', 'proc', 'coroutines'],
        exercise:
          'Set GOMAXPROCS=1 and run a CPU-bound benchmark, then GOMAXPROCS=4. Explain the numbers with the local-queue/work-stealing model, not with "more CPUs".',
        checkpoint: ['What happens to the P when a goroutine enters a blocking syscall?', 'Why does GOMAXPROCS=1 not deadlock a program that blocks on I/O?'],
      },
      {
        id: 'channels-sync-internals',
        title: 'Channels and mutexes under the hood',
        minutes: 50,
        ideas: [
          'hchan holds a ring buffer, send/recv wait queues of sudogs, and a lock. A blocked sender is parked with its goroutine, resumed by the receiver that copies the value directly.',
          'sync.Mutex spins briefly, then parks. It has a starvation mode: after 1ms of waiting, ownership is handed directly to the waiter to bound tail latency.',
          'sync.Pool is per-P, victim-cached, and cleared by GC. It is for reducing allocation churn, not for caching. Never put anything in it that must survive.',
        ],
        read: ['channels-internals', 'sync-pkg', 'proc'],
        exercise:
          'Micro-benchmark a channel ping-pong against an atomic counter across two goroutines. Explain the gap in terms of parking and cache-line transfer.',
        checkpoint: ['What is a sudog?', 'When does a mutex switch to starvation mode, and why?'],
      },
      {
        id: 'gc',
        title: 'The garbage collector, honestly',
        minutes: 70,
        ideas: [
          'Go uses concurrent, non-generational, non-compacting tri-color mark-sweep. It targets a small multiple of live heap, trades throughput for latency, and keeps pauses in the tens of microseconds.',
          'The write barrier keeps the tri-color invariant during concurrent marking: every pointer write is recorded so no live object is missed. The cost is a small tax on all pointer writes.',
          'GOGC sets the heap growth target; GOMEMLIMIT sets a hard soft-limit that makes the GC work harder near the ceiling. GOMEMLIMIT is what you set in containers. Green Tea (1.25+) restructures marking around spans for locality.',
        ],
        code: {
          file: 'gctune.sh',
          body: `# see every GC cycle
GODEBUG=gctrace=1 ./server

# container-sized heap ceiling (soft limit)
GOMEMLIMIT=1500MiB ./server

# find allocations that survive
go tool pprof -http=:8080 http://localhost:6060/debug/pprof/heap`,
        },
        read: ['gc-guide', 'ismm', 'go15gc', 'greentea'],
        exercise:
          'Run a service with GODEBUG=gctrace=1 and count GC cycles per second. Then cut allocations in the hot path by 50% and show the cycle rate drop.',
        checkpoint: ['Why does Go not compact the heap?', 'What does GOMEMLIMIT change about GC behaviour under pressure?'],
      },
      {
        id: 'measure',
        title: 'Measure, do not guess',
        minutes: 70,
        ideas: [
          'Benchmarks: b.ReportAllocs, b.ResetTimer, sub-benchmarks, and benchstat for statistical significance. A single ns/op number is not a result.',
          'Profiles: CPU (where time goes), heap (what is live vs allocated), mutex and block (contention), goroutine (leaks). Start at the top of the flame graph, not the bottom.',
          'Execution traces show scheduler latency, GC pauses, and syscall blocking on a timeline. Use them for latency problems that profiles cannot explain.',
        ],
        code: {
          file: 'bench_test.go',
          body: `func BenchmarkParse(b *testing.B) {
	input := []byte(\`{"id":1,"name":"a"}\`)
	b.ReportAllocs()
	b.SetBytes(int64(len(input)))
	for i := 0; i < b.N; i++ {
		var v Payload
		if err := json.Unmarshal(input, &v); err != nil {
			b.Fatal(err)
		}
	}
}
// go test -bench=Parse -benchmem -count=10 | tee new.txt
// benchstat old.txt new.txt`,
        },
        read: ['pprof', 'benchstat', 'diagnostics', 'pgo', 'perfbook'],
        exercise:
          'Optimize a JSON handler from 900 to under 500 ns/op with -benchmem evidence, and prove it with benchstat rather than a single run.',
        checkpoint: ['What is the difference between allocs/op and B/op?', 'When is a CPU profile misleading?'],
      },
    ],
  },
  {
    id: 'backend',
    num: '06',
    title: 'The Backend Substrate',
    tagline: 'net/http is a complete server. Most services do not need a framework — they need discipline.',
    weeks: '2 weeks',
    accent: 'cyan',
    premise:
      'HTTP is the contract your users see. In Go the standard library gives you a production-grade server, a router, and a client. What it does not give you is a request lifecycle policy: timeouts, limits, shutdown, and error mapping. This phase builds that policy.',
    build: 'A JSON API with routing, middleware, validation, error envelopes, and graceful shutdown — no framework.',
    lessons: [
      {
        id: 'http-lifecycle',
        title: 'The life of a request',
        minutes: 55,
        ideas: [
          'Accept → TLS → read request line and headers → route → handler → response. Each stage has a timeout, and every default in http.Server is unsafe for the public internet: no ReadTimeout, no WriteTimeout, no IdleTimeout.',
          'Set ReadHeaderTimeout (Slowloris), ReadTimeout, WriteTimeout, IdleTimeout, and MaxHeaderBytes. Enforce a body size with http.MaxBytesReader. These four lines prevent most trivial DoS.',
          'One goroutine per connection. That is the whole concurrency model — which is why a handler must never block forever without a context deadline.',
        ],
        code: {
          file: 'server.go',
          body: `srv := &http.Server{
	Addr:              ":8080",
	Handler:           router,
	ReadHeaderTimeout: 5 * time.Second,
	ReadTimeout:       15 * time.Second,
	WriteTimeout:      30 * time.Second,
	IdleTimeout:       90 * time.Second,
	MaxHeaderBytes:    1 << 20,
}`,
        },
        read: ['nethttp', 'http-semantics', 'wiki-app'],
        exercise:
          'Slowloris your own server with 200 half-open connections before and after setting ReadHeaderTimeout. Watch the difference in accepted connections.',
        checkpoint: ['What is the danger of a zero WriteTimeout?', 'Why does one goroutine per connection scale to tens of thousands?'],
      },
      {
        id: 'handlers-middleware',
        title: 'Handlers, middleware, and routing you can read',
        minutes: 60,
        ideas: [
          'http.Handler is one method. http.HandlerFunc is an adapter. Middleware is a function from handler to handler. That is the entire framework, and it composes without magic.',
          'Go 1.22 ServeMux supports method and wildcard patterns: "GET /accounts/{id}". Request.PathValue("id"). No third-party router required for most APIs.',
          'Every middleware must do one thing: recover, log, trace, authenticate, limit, timeout. Order matters: recover outermost, then trace, then auth, then business.',
        ],
        code: {
          file: 'mux.go',
          body: `mux := http.NewServeMux()
mux.HandleFunc("GET /v1/accounts/{id}", h.getAccount)
mux.HandleFunc("POST /v1/accounts", h.createAccount)
mux.HandleFunc("GET /v1/accounts/{id}/ledger", h.listLedger)

// middleware chain, outermost first
var handler http.Handler = mux
handler = Recover(handler)
handler = Trace(handler)
handler = RequestID(handler)
handler = Log(handler)
handler = Auth(handler)`,
        },
        read: ['routing', 'nethttp', 'practicalgo'],
        exercise:
          'Write Timeout, RequestID, and Log middleware in under 60 lines total. Prove ordering by logging the same request ID in all three.',
        checkpoint: ['Why is middleware a function of http.Handler?', 'What does PathValue return for a missing wildcard?'],
      },
      {
        id: 'json-boundary',
        title: 'JSON is a boundary, not a model',
        minutes: 50,
        ideas: [
          'Separate wire DTOs from domain types. Wire types change for compatibility; domain types change for correctness. Letting one type do both couples your API to your schema.',
          'Decode strictly: DisallowUnknownFields, a MaxBytesReader, and explicit validation with field-level errors. Never trust a client-supplied ID, tenant, or role.',
          'Stream large payloads with json.Decoder rather than reading the whole body. Return a consistent error envelope so clients can branch on code, not on prose.',
        ],
        code: {
          file: 'decode.go',
          body: `func decode[T any](w http.ResponseWriter, r *http.Request, dst *T) error {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		return fmt.Errorf("invalid json: %w", err)
	}
	if dec.More() {
		return errors.New("body must contain a single json object")
	}
	return nil
}`,
        },
        read: ['json-blog', 'nethttp'],
        exercise:
          'Add an error envelope {code, message, fields} and map five domain errors to status codes in one place. Then write a test for each mapping.',
        checkpoint: ['Why is DisallowUnknownFields risky for a public API?', 'Where should tenant ID come from?'],
      },
      {
        id: 'lifecycle',
        title: 'Startup, shutdown, and staying up',
        minutes: 55,
        ideas: [
          'Graceful shutdown: catch SIGTERM, stop accepting, let in-flight requests finish within a budget, then exit. srv.Shutdown(ctx) does exactly that.',
          'Liveness answers "is the process wedged"; readiness answers "should traffic come here". Do not put dependency checks in liveness — it causes restart storms.',
          'A process that starts serving before its dependencies are ready fails its first thousand requests. Warm up, then flip readiness.',
        ],
        code: {
          file: 'shutdown.go',
          body: `ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
defer stop()

go func() {
	if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		slog.Error("listen", "err", err)
		os.Exit(1)
	}
}()

<-ctx.Done()
shutdownCtx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
defer cancel()
if err := srv.Shutdown(shutdownCtx); err != nil {
	slog.Error("shutdown", "err", err)
}`,
        },
        read: ['nethttp', 'twelvefactor', 'sre-book'],
        exercise:
          'Send SIGTERM under 50 req/s load and prove zero dropped requests in the client. Then remove the timeout and watch it hang.',
        checkpoint: ['Why is Shutdown better than os.Exit?', 'What belongs in a readiness probe?'],
      },
    ],
  },
  {
    id: 'data',
    num: '07',
    title: 'Data & State',
    tagline: 'The database is where correctness is won or lost. Go is just the caller.',
    weeks: '2 weeks',
    accent: 'amber',
    premise:
      'Most backend bugs live at the state boundary: lost updates, phantom reads, N+1 queries, cache stampedes, duplicated payments. This phase teaches the database as a correctness tool and Go as its disciplined client.',
    build: 'A transactional ledger with migrations, optimistic concurrency, an idempotency table, and a cache.',
    lessons: [
      {
        id: 'postgres',
        title: 'Postgres is your correctness engine',
        minutes: 65,
        ideas: [
          'Know the isolation levels: Read Committed (default) allows non-repeatable reads; Repeatable Read in Postgres is snapshot isolation and can still produce serialization anomalies; Serializable is real but requires retries.',
          'MVCC means readers do not block writers and dead tuples accumulate until vacuum. Long transactions hold back the xmin horizon and bloat the whole database. Keep transactions short.',
          'Indexes are B-trees (plus GIN/GiST for JSON and search). EXPLAIN (ANALYZE, BUFFERS) is the only way to know whether your index is used. Partial and covering indexes are usually the win.',
        ],
        read: ['interdb', 'ddia'],
        exercise:
          'Reproduce a lost update with two concurrent read-modify-write transactions at Read Committed. Fix it with SELECT ... FOR UPDATE, then again with a version column.',
        checkpoint: ['What does Repeatable Read actually give you in Postgres?', 'Why are long transactions dangerous even if they are read-only?'],
      },
      {
        id: 'database-sql',
        title: 'database/sql is a pool, not a connection',
        minutes: 60,
        ideas: [
          'sql.DB is a pool. SetMaxOpenConns protects the database; SetMaxIdleConns reduces reconnects; ConnMaxLifetime avoids stale server-side connections behind a load balancer.',
          'Every query takes a context. Without one, a cancelled request keeps holding a connection until the query finishes — the classic pool exhaustion cascade.',
          'Scan into typed fields, close rows, check rows.Err(). Prefer explicit SQL with sqlc over reflection ORMs: you keep the query, you gain compile-time column checks.',
        ],
        code: {
          file: 'db.go',
          body: `db, err := sql.Open("pgx", dsn)
if err != nil {
	return nil, err
}
db.SetMaxOpenConns(25)
db.SetMaxIdleConns(25)
db.SetConnMaxLifetime(30 * time.Minute)
db.SetConnMaxIdleTime(5 * time.Minute)

if err := db.PingContext(ctx); err != nil {
	return nil, fmt.Errorf("ping: %w", err)
}`,
        },
        read: ['database-sql', 'db-tutorial', 'pgx', 'sqlc'],
        exercise:
          'Load-test a handler that forgets context. Watch pg_stat_activity climb and the pool saturate. Add the context and re-run.',
        checkpoint: ['What happens when all connections are in use?', 'Why set ConnMaxLifetime behind PgBouncer?'],
      },
      {
        id: 'migrations',
        title: 'Schema evolution without a maintenance window',
        minutes: 50,
        ideas: [
          'Expand/contract: add the new column nullable, dual-write, backfill in batches, switch reads, then drop. Every step is deployable independently and reversible.',
          'Migrations are code: versioned files, checked into the repo, run by a job before rollout, never edited after merge. They must be safe to run twice (idempotent) when possible.',
          'Never rename or drop in the same deploy that stops using the column. Old and new code run simultaneously during a rolling deploy.',
        ],
        read: ['migrate', 'interdb', 'builders'],
        exercise:
          'Rename a column in three deploys with zero downtime against a running service. Write the migration files and the compatibility code.',
        checkpoint: ['Why does a rename break a rolling deploy?', 'How do you backfill 100M rows without locking the table?'],
      },
      {
        id: 'caching-idempotency',
        title: 'Caching, idempotency, and exactly-once-ish',
        minutes: 65,
        ideas: [
          'Cache-aside is the default: read cache, on miss read DB and populate with a TTL. Protect the miss path with singleflight so a stampede does not hit the database 10k times.',
          'Invalidation is the hard part. Prefer TTLs plus write-through for correctness-critical data, and accept bounded staleness explicitly rather than accidentally.',
          'Idempotency: a unique key per logical operation, a table with the response, and a unique constraint that makes the second attempt return the first result. This is how you turn at-least-once delivery into one payment.',
        ],
        code: {
          file: 'idempotency.sql',
          body: `create table idempotency_keys (
  key         text primary key,
  request_hash text not null,
  status_code int,
  response    jsonb,
  created_at  timestamptz not null default now()
);

-- insert-once wins the race; the loser reads the winner's response
insert into idempotency_keys (key, request_hash)
values ($1, $2)
on conflict (key) do nothing
returning key;`,
        },
        read: ['singleflight', 'ddia', 'builders'],
        exercise:
          'Implement POST /payments with an Idempotency-Key header. Fire the same request 20 times concurrently and prove exactly one charge exists, with identical responses.',
        checkpoint: ['What breaks if the idempotency key is scoped globally instead of per tenant?', 'Why is a cache stampede worse than a cold cache?'],
      },
    ],
  },
  {
    id: 'production',
    num: '08',
    title: 'Production Systems',
    tagline: 'Software that runs at 3am is a different discipline than software that passes tests.',
    weeks: '2 weeks',
    accent: 'green',
    premise:
      'Production is a system of feedback loops: logs, metrics, traces, SLOs, and the operational habits that keep them honest. This phase is about making failure visible, bounded, and boring.',
    build: 'Instrument the API end to end: structured logs, RED metrics, OTel traces, SLOs, and a load-shedding path.',
    lessons: [
      {
        id: 'observability',
        title: 'Logs, metrics, traces: pick the right tool',
        minutes: 60,
        ideas: [
          'Logs are for events with detail; metrics are for aggregates and alerting; traces are for causality across services. Emitting all three from one request, correlated by trace ID, is the baseline.',
          'Use log/slog with a JSON handler in production and a text handler in development. Log at boundaries, not at every function. Include request_id, tenant_id, trace_id, and duration.',
          'Metrics that matter: rate, errors, duration (RED) per endpoint; saturation, utilization (USE) per resource. High-cardinality labels (user ID, raw path) will destroy your metrics bill.',
        ],
        code: {
          file: 'logging.go',
          body: `logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{
	Level: slog.LevelInfo,
}))
slog.SetDefault(logger)

// request-scoped, correlated
log := logger.With("request_id", rid, "trace_id", trace.SpanContextFromContext(ctx).TraceID())
log.InfoContext(ctx, "charge.settled", "tenant", tid, "amount_cents", amt, "dur_ms", ms)`,
        },
        read: ['slog', 'otel-go', 'sre-book'],
        exercise:
          'Add tracing to a three-service call chain and find the slow hop from the trace alone, without reading any logs.',
        checkpoint: ['When is a log line the wrong tool?', 'Why are user IDs a bad metric label?'],
      },
      {
        id: 'failure',
        title: 'Failure is the default',
        minutes: 65,
        ideas: [
          'Every network call needs a timeout. Timeouts need to be shorter than the caller\u2019s deadline, and the budget must shrink as the request travels down the stack.',
          'Retries without jitter create synchronized retry storms. Retry only idempotent operations, with exponential backoff, a cap, and a budget. Retry at one layer, not at five.',
          'Circuit breaking and load shedding protect the system, not the request. It is correct to return 503 fast when the alternative is a total collapse.',
        ],
        code: {
          file: 'resilience.go',
          body: `func retry(ctx context.Context, n int, fn func(context.Context) error) error {
	var err error
	for i := 0; i < n; i++ {
		if err = fn(ctx); err == nil {
			return nil
		}
		if !isRetryable(err) {
			return err
		}
		// full jitter
		d := time.Duration(rand.Int63n(int64(50*time.Millisecond) << i))
		select {
		case <-time.After(d):
		case <-ctx.Done():
			return ctx.Err()
		}
	}
	return err
}`,
        },
        read: ['builders', 'sre-book', 'twelvefactor'],
        exercise:
          'Point your service at a dependency that fails 30% of the time. Measure p99 with and without retry+jitter. Then remove the timeout and observe the cascade.',
        checkpoint: ['Why is retrying at every layer dangerous?', 'What does a circuit breaker actually save?'],
      },
      {
        id: 'ship',
        title: 'Ship it: build, deploy, verify',
        minutes: 55,
        ideas: [
          'A static binary plus a distroless image is a 10MB deploy artifact. CGO_ENABLED=0, -trimpath, -ldflags="-s -w". Cross-compile for linux/arm64 in one command.',
          'Config comes from the environment: no secrets in images, no environment-specific code. Fail fast at startup if a required variable is missing.',
          'CI must run: build, vet, staticcheck, tests with -race, and a migration dry run. A canary plus a rollback command is worth more than a perfect test suite.',
        ],
        code: {
          file: 'Dockerfile',
          body: `FROM golang:1.24 AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/api /api
USER nonroot:nonroot
ENTRYPOINT ["/api"]`,
        },
        read: ['twelvefactor', 'sre-book'],
        exercise:
          'Get your image under 20MB and your cold start under 200ms. Then prove the binary runs with a read-only filesystem.',
        checkpoint: ['Why does CGO_ENABLED=0 matter for containers?', 'What should happen at startup when config is invalid?'],
      },
      {
        id: 'slo',
        title: 'SLOs, capacity, and the math of latency',
        minutes: 50,
        ideas: [
          'An SLO is a target over a window: 99.9% of requests under 300ms over 28 days. The error budget is the remaining 0.1%, and it decides whether you ship features or fix reliability.',
          'Utilization behaves non-linearly: an M/M/1 queue\u2019s wait explodes as utilization approaches 1. Going from 70% to 90% utilization can triple latency. Leave headroom.',
          'Little\u2019s Law: concurrency = arrival rate × latency. At 2000 rps and 50ms, you need 100 concurrent requests of capacity — per dependency, not per service.',
        ],
        read: ['sre-book', 'ddia', 'builders'],
        exercise:
          'Compute the required connection pool for 500 rps at 40ms DB latency. Compare with your current SetMaxOpenConns and explain the gap.',
        checkpoint: ['Why is a utilization target of 95% dangerous?', 'What does an error budget authorize?'],
      },
    ],
  },
  {
    id: 'distributed',
    num: '09',
    title: 'Distributed Systems & Architecture',
    tagline: 'Networks are not reliable, clocks are not ordered, and the failure you forgot is the one that happens.',
    weeks: '2–3 weeks',
    accent: 'violet',
    premise:
      'Once you have two processes, you have partial failure. This phase gives you the vocabulary and the papers: replication, partitioning, consensus, and the asynchronous patterns that keep a system correct when messages are duplicated and reordered.',
    build: 'A design document for a multi-region write path, plus a working outbox + queue consumer.',
    lessons: [
      {
        id: 'partial-failure',
        title: 'Why distributed is a different discipline',
        minutes: 50,
        ideas: [
          'A local call either returns or panics. A remote call can return late, never, twice, or with a stale answer. There is no reliable "did it happen".',
          'CAP is about behaviour during a partition, not a menu: you either refuse writes (consistency) or accept divergence (availability). PACELC adds the latency tradeoff when there is no partition.',
          'Design for at-least-once delivery and idempotent handlers. Exactly-once delivery does not exist; exactly-once effects come from idempotency plus a transaction.',
        ],
        read: ['ddia', 'lamport-clocks'],
        exercise:
          'Write the failure matrix for a payment flow: what happens at each step if the process dies before, during, and after the commit? Then design the recovery for each.',
        checkpoint: ['What does CAP not say?', 'Why is "exactly once" usually a marketing term?'],
      },
      {
        id: 'replication',
        title: 'Replication and partitioning',
        minutes: 65,
        ideas: [
          'Single-leader replication is the default: writes to the leader, reads from followers, replication lag means stale reads. Read-your-writes needs sticky routing or a synchronous replica.',
          'Quorums (W + R > N) give you overlap, not linearizability. Sloppy quorums and hinted handoff trade correctness for availability, as Dynamo showed.',
          'Partitioning by key gives locality but hot spots. Consistent hashing bounds reshuffling; virtual nodes smooth the distribution. Rebalancing is the operational tax.',
        ],
        read: ['ddia', 'dynamo', 'bigtable', 'spanner'],
        exercise:
          'Given 12 shards and a tenant with 40% of traffic, design a mitigation that does not require resharding. Then measure the cost of the fix.',
        checkpoint: ['When does W + R > N not give you a consistent read?', 'Why do hot partitions beat hot nodes as a failure mode?'],
      },
      {
        id: 'consensus',
        title: 'Consensus, leases, and coordination',
        minutes: 60,
        ideas: [
          'Raft: leader election by randomized timeouts, log replication with majority commit, and safety from the election restriction. Understand why a minority cannot commit.',
          'Consensus is expensive: one round trip to a majority per write. Use it for metadata, leases, and leader election — not for your hot data path.',
          'Leases have a subtle failure: a paused process can believe it still holds one. Fencing tokens make stale holders harmless.',
        ],
        read: ['raft', 'ddia'],
        exercise:
          'Implement a Raft-ish leader lease with a fencing token in Go, and construct a test where the old leader wakes up and must be rejected.',
        checkpoint: ['Why does Raft need a majority, not all nodes?', 'What problem do fencing tokens solve that leases do not?'],
      },
      {
        id: 'async',
        title: 'Queues, outbox, and sagas',
        minutes: 60,
        ideas: [
          'Transactional outbox: write the event to an outbox table in the same transaction as the state change, then relay it. This is the only reliable way to publish without 2PC.',
          'Consumers must be idempotent and ordered only where it matters. Use a dedupe key, and a dead-letter queue with an owner and an alert — not a silent graveyard.',
          'A saga is a sequence of local transactions with compensating actions. It is not atomic, so every step needs a compensation and every compensation must be safe to retry.',
        ],
        code: {
          file: 'outbox.go',
          body: `tx, _ := db.BeginTx(ctx, nil)
defer tx.Rollback()

if _, err := tx.ExecContext(ctx, "update accounts set balance = balance - $1 where id = $2", amt, id); err != nil {
	return err
}
if _, err := tx.ExecContext(ctx, "insert into outbox (topic, payload) values ($1, $2)", "transfer.requested", payload); err != nil {
	return err
}
return tx.Commit()

// a separate relay polls the outbox, publishes, and marks rows sent.
// at-least-once publish + idempotent consumer = correct.`,
        },
        read: ['ddia', 'builders', 'dapper'],
        exercise:
          'Build the outbox relay with a crash between publish and mark-sent. Prove the consumer dedupes and the final state is correct.',
        checkpoint: ['Why is publishing inside a transaction impossible without an outbox or 2PC?', 'What makes a good dead-letter queue?'],
      },
    ],
  },
  {
    id: 'capstone',
    num: '10',
    title: 'Capstone: Build Ledgerline',
    tagline: 'A usage-metering and billing API. Small enough to finish, deep enough to interview on.',
    weeks: '3–4 weeks',
    accent: 'cyan',
    premise:
      'Everything above collapses into one artefact. Ledgerline ingests usage events, aggregates them per tenant, prices them, and settles invoices — with idempotency, concurrency, and observability as first-class requirements.',
    build: 'A deployable Go service with 85%+ test coverage on the domain, migrations, OTel traces, and a load test.',
    lessons: [
      {
        id: 'spec',
        title: 'The specification',
        minutes: 40,
        ideas: [
          'Endpoints: POST /v1/events (idempotent, batched), GET /v1/usage, POST /v1/invoices/{id}/settle, GET /healthz, GET /readyz.',
          'Invariants: events are never lost or double-counted; an invoice settles at most once; usage reads are consistent per tenant; p99 ingest under 50ms at 500 rps.',
          'Constraints: Postgres only, no framework, standard library HTTP, one binary, graceful shutdown, race-clean CI.',
        ],
        read: ['letsgo', 'layout', 'twelvefactor'],
        exercise:
          'Write the API contract and the five invariants before writing any code. Get someone to try to break the invariants on paper.',
        checkpoint: ['Which invariant needs a database constraint, not application logic?', 'What is the failure mode if ingest is not idempotent?'],
      },
      {
        id: 'milestones',
        title: 'Milestones, in dependency order',
        minutes: 60,
        ideas: [
          'M1 skeleton: config, logger, server, health, graceful shutdown, CI with -race. M2 domain: events, aggregation, pricing as pure functions with table tests.',
          'M3 persistence: schema, migrations, sqlc queries, transactional ingest, idempotency keys. M4 API: handlers, validation, error envelope, auth stub.',
          'M5 operations: metrics, traces, load test, pprof endpoint behind auth, Dockerfile, README with a runbook.',
        ],
        read: ['sqlc', 'migrate', 'otel-go', 'testcontainers'],
        exercise:
          'Ship M1 in one day. A working skeleton with graceful shutdown and CI is worth more than a perfect domain model that cannot be deployed.',
        checkpoint: ['Why does the domain layer come before the database?', 'What makes M1 done?'],
      },
      {
        id: 'review',
        title: 'The review checklist',
        minutes: 45,
        ideas: [
          'Correctness: every error handled or deliberately ignored; every goroutine has an owner and an exit; every query has a context; every mutation is idempotent or documented as not.',
          'Operations: timeouts configured, pool sized, readiness distinct from liveness, logs correlated, metrics cardinality bounded, shutdown drains.',
          'Craft: package boundaries match the domain, interfaces are declared by consumers, tests name the behaviour, benchmarks exist for the hot path.',
        ],
        read: ['codereview', '100go', 'perfbook'],
        exercise:
          'Review your own capstone as a hostile reviewer. List ten things you would reject, then fix the three that matter most.',
        checkpoint: ['Which of your tests would fail if the implementation were subtly wrong?', 'What is your rollback plan?'],
      },
    ],
  },
];

export const TOTAL_LESSONS = PHASES.reduce((n, p) => n + p.lessons.length, 0);
export const TOTAL_MINUTES = PHASES.reduce(
  (n, p) => n + p.lessons.reduce((m, l) => m + l.minutes, 0),
  0,
);
