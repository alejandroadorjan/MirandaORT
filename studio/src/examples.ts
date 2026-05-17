export type ExampleSnippet = {
  id: string;
  label: string;
  code: string;
};

export const EXAMPLES: ExampleSnippet[] = [
  {
    id: 'hello',
    label: 'Hello',
    code: `|| Minimal program — result of main is printed
main = "Hello from Miranda"
`,
  },
  {
    id: 'fib',
    label: 'Fibonacci',
    code: `|| Classic doubly-recursive Fibonacci
fib n = 1,                   if n<=2
      = fib(n-1) + fib(n-2), otherwise

main = fib 12
`,
  },
  {
    id: 'iterate',
    label: 'Powers (lazy)',
    code: `|| take from an infinite iterate
main = take 12 (iterate (*3) 1)
`,
  },
  {
    id: 'sum-squares',
    label: 'Sum of squares',
    code: `sq x = x * x

squares xs = map sq xs

main = sum (squares [1..25])
`,
  },
  {
    id: 'studio-math',
    label: 'Studio · math_extra',
    code: `%include <studio/math_extra>

|| factorial via bundled miralib/studio helpers
main = factorial 10
`,
  },
];

export const DEFAULT_CODE = EXAMPLES[1]!.code;
