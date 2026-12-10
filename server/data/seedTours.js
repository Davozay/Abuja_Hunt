const u = (id) => `https://images.unsplash.com/${id}?q=80&w=1200&auto=format&fit=crop`;

module.exports = [
  {
    title: 'Taste of Abuja Food Crawl',
    slug: 'taste-of-abuja',
    tagline: 'Wuye to Wuse 2 — eat the city in one evening',
    description:
      'Our signature hunt. We hit the viral akara spot, fire-side suya, a proper sit-down restaurant and a sweet finish — with transport, a guide, and all the gist about each stop. Come hungry, leave happy.',
    duration: '5 hours (evening)',
    groupSize: '2 – 12 people',
    price: '₦45,000 / person',
    includes: ['All food tastings', 'Private transport', 'Local guide + photographer', 'Bottled water'],
    stops: ['Viral Akara Spot, Wuye', 'Suya Night, Garki', "Nephew's Pizza, Wuse 2", 'Rooftop dessert & city views'],
    image: u('photo-1555939594-58d7cb561ad1'),
    featured: true,
  },
  {
    title: 'Abuja City Highlights',
    slug: 'city-highlights',
    tagline: 'Parks, crafts, lakes and lookouts in one day',
    description:
      'First time in Abuja? This is the day that makes you fall in love with the city. Green parks, the crafts village, Jabi Lake at golden hour and the best photo stops — planned end to end, you just explore.',
    duration: 'Full day (8am – 6pm)',
    groupSize: '2 – 15 people',
    price: '₦60,000 / person',
    includes: ['Private transport', 'Entry fees', 'Lunch at a Hunt-listed spot', 'Local guide + photographer'],
    stops: ['Millennium Park', 'Arts & Crafts Village', 'Lunch in Maitama', 'Jabi Lake golden hour'],
    image: u('photo-1519331379826-f10be5486c6f'),
    featured: true,
  },
  {
    title: 'Detty Abuja Night Out',
    slug: 'detty-night-out',
    tagline: 'Dinner, rooftop, lounge — the city after dark',
    description:
      'Abuja after dark, done right. Dinner at a top restaurant, cocktails with skyline views, then a lounge to close the night. Safe transport all night so the only thing you plan is your outfit.',
    duration: '6pm – late',
    groupSize: '2 – 10 people',
    price: '₦35,000 / person',
    includes: ['Dinner reservation', 'Rooftop table', 'All-night transport', 'Guide / plug for the night'],
    stops: ['Dinner, Wuse 2', 'Rooftop cocktails', 'Lounge & music', 'Safe drop-off'],
    image: u('photo-1514362545857-3bc16c4c7d1b'),
    featured: false,
  },
];
