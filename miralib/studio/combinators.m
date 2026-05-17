||Small combinators for scripts in Miranda Studio · %include <studio/combinators>

%export applytwice thrice converse2

applytwice :: (*->*)->*->*
applytwice f x = f (f x)

thrice :: (*->*)->*->*
thrice f x = f (f (f x))

||Binary converse: converse2 f x y === f y x
converse2 :: (*->**->***)->**->*->***
converse2 f x y = f y x
