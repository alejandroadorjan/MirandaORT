||Fibonacci helpers (same recurrence as textbook examples).
||Usage: %include <studio/fib_defs>

%export fib fibonacci

fib :: num->num
fib n = 1,		       if n<=2
      = fib(n-1)+fib(n-2), otherwise

fibonacci :: num->num
fibonacci = fib
