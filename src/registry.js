export const TOPICS = [
  {
    slug: 'lebesgue-measure',
    title: 'Lebesgue measure',
    tag: 'Analysis',
    summary: 'Wrap broken-up pieces or dust in shrinking strips of tape to measure their total length.',
    status: 'ready',
    hasMath: true,
    prerequisites: [],
    related: ['riemann-vs-lebesgue', 'cantor-set', 'rationals-measure-zero']
  },
  {
    slug: 'riemann-vs-lebesgue',
    title: 'Riemann versus Lebesgue integration',
    tag: 'Analysis',
    summary: 'Slice the domain into vertical bars or slice the range into horizontal levels — and watch both sums converge.',
    status: 'ready',
    hasMath: true,
    prerequisites: ['lebesgue-measure'],
    related: ['cantor-set', 'rationals-measure-zero']
  },
  {
    slug: 'cantor-set',
    title: 'The Cantor set and Lebesgue measure',
    tag: 'Analysis',
    summary: 'Remove the middle third forever: total length (2/3)^n vanishes while uncountably many points survive.',
    status: 'ready',
    hasMath: true,
    prerequisites: ['lebesgue-measure'],
    related: ['rationals-measure-zero', 'cantor-dust']
  },
  {
    slug: 'rationals-measure-zero',
    title: 'Why the rationals have measure zero',
    tag: 'Analysis',
    summary: 'List all rational numbers in [0, 1] and cover the k-th one with an interval of length ε / 2^k.',
    status: 'ready',
    hasMath: true,
    prerequisites: ['lebesgue-measure'],
    related: ['cantor-set', 'riemann-vs-lebesgue']
  },
  {
    slug: 'torus',
    title: 'The torus',
    tag: 'Geometry',
    summary: 'Revolve one circle around an axis to form the surface S¹ × S¹, and measure its area and volume.',
    status: 'ready',
    hasMath: true,
    prerequisites: [],
    related: ['parametric-surface-explorer', 'mobius-and-klein-bottle', 'riemann-vs-lebesgue']
  },
  {
    slug: 'fourier-series-gibbs',
    title: 'Fourier series and the Gibbs phenomenon',
    tag: 'Analysis',
    summary: 'Adding sine harmonics toward a square wave and watching the 9% corner overshoot persist.',
    status: 'ready',
    hasMath: true,
    prerequisites: [],
    related: ['riemann-vs-lebesgue']
  },
  {
    slug: 'monte-carlo-volume',
    title: 'Monte Carlo volume estimator',
    tag: 'Analysis',
    summary: 'Estimating area and high-dimensional volume by counting random darts inside a shape.',
    status: 'ready',
    hasMath: true,
    prerequisites: ['lebesgue-measure'],
    related: ['riemann-vs-lebesgue']
  },
  {
    slug: 'parametric-surface-explorer',
    title: 'Parametric surface explorer',
    tag: 'Geometry',
    summary: 'Mapping a flat coordinate rectangle (u, v) into curved 3D surfaces.',
    status: 'planned',
    prerequisites: ['torus'],
    related: ['mobius-and-klein-bottle']
  },
  {
    slug: 'platonic-solids-euler',
    title: 'Platonic solids with Euler’s formula',
    tag: 'Geometry',
    summary: 'Inspect the five regular polyhedra and verify V − E + F = 2 on every face and edge.',
    status: 'planned',
    prerequisites: [],
    related: ['torus']
  },
  {
    slug: 'mobius-and-klein-bottle',
    title: 'Möbius strip and Klein bottle',
    tag: 'Geometry',
    summary: 'Gluing rectangle edges with a half-twist to build one-sided surfaces with no inside or outside.',
    status: 'ready',
    hasMath: true,
    prerequisites: ['torus'],
    related: ['parametric-surface-explorer']
  },
  {
    slug: '4d-polytope-projection',
    title: '4D polytope projection',
    tag: 'Geometry',
    summary: 'Rotating a tesseract in four dimensions and casting its shadow into 3D space.',
    status: 'planned',
    prerequisites: ['platonic-solids-euler'],
    related: ['torus']
  },
  {
    slug: 'sierpinski-tetrahedron',
    title: 'Sierpinski tetrahedron',
    tag: 'Fractals',
    summary: 'Subdividing a tetrahedron recursively so surface area stays constant while volume drops to zero.',
    status: 'planned',
    prerequisites: ['cantor-set'],
    related: ['menger-sponge', 'cantor-dust']
  },
  {
    slug: 'menger-sponge',
    title: 'Menger sponge',
    tag: 'Fractals',
    summary: 'Punching square tunnels through a cube until infinite area encloses zero volume.',
    status: 'planned',
    prerequisites: ['cantor-set'],
    related: ['sierpinski-tetrahedron', 'cantor-dust']
  },
  {
    slug: 'cantor-dust',
    title: 'Cantor dust',
    tag: 'Fractals',
    summary: 'The Cartesian product of the Cantor set with itself in two and three dimensions.',
    status: 'planned',
    prerequisites: ['cantor-set'],
    related: ['sierpinski-tetrahedron', 'menger-sponge']
  },
  {
    slug: 'matrix-on-cube',
    title: 'A matrix acting on a cube',
    tag: 'Linear algebra',
    summary: 'Watch linear shear, rotation, and scaling deform the unit cube.',
    status: 'ready',
    hasMath: true,
    prerequisites: [],
    related: ['eigenvectors', 'determinant-volume', 'singular-values']
  },
  {
    slug: 'eigenvectors',
    title: 'Eigenvectors',
    tag: 'Linear algebra',
    summary: 'The rare directions that stay on their own span after a linear transformation.',
    status: 'ready',
    hasMath: true,
    prerequisites: ['matrix-on-cube'],
    related: ['singular-values', 'determinant-volume']
  },
  {
    slug: 'determinant-volume',
    title: 'Determinant as volume scaling',
    tag: 'Linear algebra',
    summary: 'Seeing det(A) as the signed factor by which a matrix scales area or volume.',
    status: 'ready',
    hasMath: true,
    prerequisites: ['matrix-on-cube'],
    related: ['singular-values', 'eigenvectors']
  },
  {
    slug: 'singular-values',
    title: 'Singular values as a sphere stretching into an ellipsoid',
    tag: 'Linear algebra',
    summary: 'Decomposing any matrix into rotate, stretch along perpendicular axes, and rotate again.',
    status: 'ready',
    hasMath: true,
    prerequisites: ['matrix-on-cube', 'eigenvectors'],
    related: ['determinant-volume']
  },
  {
    slug: 'complex-domain-colouring',
    title: 'Complex function plotter with domain colouring',
    tag: 'Complex analysis',
    summary: 'Read phase and magnitude of f(z) across the complex plane at a glance.',
    status: 'planned',
    prerequisites: [],
    related: ['riemann-sphere']
  },
  {
    slug: 'riemann-sphere',
    title: 'Riemann sphere and stereographic projection',
    tag: 'Complex analysis',
    summary: 'Compactifying the complex plane onto a sphere with a single point at infinity.',
    status: 'planned',
    prerequisites: [],
    related: ['complex-domain-colouring']
  },
  {
    slug: 'lorenz-attractor',
    title: 'Lorenz attractor',
    tag: 'Dynamics and optimisation',
    summary: 'Nearby trajectories diverging exponentially yet tracing the same butterfly silhouette.',
    status: 'planned',
    prerequisites: [],
    related: ['vector-field-flow']
  },
  {
    slug: 'vector-field-flow',
    title: 'Vector field flow',
    tag: 'Dynamics and optimisation',
    summary: 'Drop particles into a vector field to watch sources, sinks, and orbits emerge.',
    status: 'planned',
    prerequisites: [],
    related: ['lorenz-attractor', 'gradient-descent']
  },
  {
    slug: 'gradient-descent',
    title: 'Gradient descent on a loss surface',
    tag: 'Dynamics and optimisation',
    summary: 'Following negative gradients downhill and seeing step size govern convergence or oscillation.',
    status: 'planned',
    prerequisites: [],
    related: ['vector-field-flow']
  }
];

export const TOPIC_MAP = new Map(TOPICS.map((t) => [t.slug, t]));
