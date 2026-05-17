||Studio math helpers · %include <studio/math_extra>
||Integer-oriented gcd/lcm/factorial on top of stdenv numerics.

%export gcd lcm factorial

gcd :: num->num->num
gcd x y = abs x,               if y=0
        = gcd y (x mod y),     otherwise

lcm :: num->num->num
lcm a b = abs(a*b) div gcd a b, if gcd a b ~= 0
        = 0,			  otherwise

factorial :: num->num
factorial n = foldr (*) 1 [1..n], if n>0
            = 1,		  if n=0
