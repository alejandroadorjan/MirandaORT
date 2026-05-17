||Studio list utilities · %include <studio/lists_extra>

%export windows pairwise interleave

windows :: num->[*]->[[*]]
windows n xs = [], if n<=0 \/ (#xs<n)
	     = take n xs : windows n (tl xs), otherwise

pairwise :: [*]->[(*,*)]
pairwise (x:y:zs) = (x,y) : pairwise (y:zs)
pairwise xs       = []

interleave :: [*]->[*]->[*]
interleave []     ys = ys
interleave xs     [] = xs
interleave (x:xs) (y:ys) = x:y:interleave xs ys
