export const PHONE_RAW = '919799997772';
export const PHONE_DISPLAY = '+91 97999 97772';
export const MAPS_URL = 'https://maps.google.com/maps?cid=11723959367348791288';

export const waUrl = (text) =>
  `https://wa.me/${PHONE_RAW}?text=${encodeURIComponent(text)}`;

export const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/courses', label: 'Courses' },
  { to: '/classes', label: 'Classes' },
  { to: '/about', label: 'About' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
];

export const HOME_CHAPTERS = [
  {
    title: 'Courses and syllabus',
    description:
      'Compare the 200 Hours TTC and 3 Months Certification, and read all eight syllabus subjects.',
    to: '/courses',
    cta: 'Open Courses',
  },
  {
    title: 'Daily classes',
    description:
      'Filter 14 yoga styles by goal: beginners, back pain, strength, calm mind, family, or home visits.',
    to: '/classes',
    cta: 'Open Classes',
  },
  {
    title: 'About the yogshala',
    description:
      'Meet Yoga Acharya Prabhakar Shrivastava, read student reviews, and explore memberships and NGO work.',
    to: '/about',
    cta: 'Open About',
  },
  {
    title: 'Photo gallery',
    description:
      'Practice at Swej Farm Road, aerial hammocks, partner balance, props workshops, and stage events.',
    to: '/gallery',
    cta: 'Open Gallery',
  },
  {
    title: 'Visit and contact',
    description:
      'Find directions to Sodala, opening hours, accepted payments, and send a quick WhatsApp message.',
    to: '/contact',
    cta: 'Open Contact',
  },
];

export const SYLLABUS_ITEMS = [
  {
    title: 'Asana',
    body: 'Postures, proper alignment, props, and how to adapt them safely for different bodies.',
  },
  {
    title: 'Pranayama',
    body: 'Traditional breath practices, the sequence they are learned in, and essential precautions.',
  },
  {
    title: 'Shatkarma',
    body: 'The six classical cleansing practices, studied step by step under close supervision.',
  },
  {
    title: 'Mudra and bandha',
    body: 'Seals and energetic locks taught alongside breath work and seated practice.',
  },
  {
    title: 'Dhyana',
    body: 'Seated stillness, concentration techniques, and practical meditation habits.',
  },
  {
    title: 'Anatomy',
    body: 'How joints, muscles and breath move inside a posture, and when to pause or modify.',
  },
  {
    title: 'Philosophy',
    body: 'Reading the classical yoga texts, beginning with the Hatha Yoga Pradipika.',
  },
  {
    title: 'Teaching practice',
    body: 'Sequencing a class, giving clear cues, using your voice, and guiding a group.',
  },
];

export const CLASS_FILTERS = [
  { id: 'all', label: 'Show all' },
  { id: 'new', label: 'Beginners' },
  { id: 'pain', label: 'Back pain' },
  { id: 'strength', label: 'Strength' },
  { id: 'calm', label: 'Calm mind' },
  { id: 'weight', label: 'Weight loss' },
  { id: 'family', label: 'Family' },
  { id: 'home', label: 'At home' },
];

export const CLASSES = [
  {
    name: 'Hatha yoga',
    tags: ['new', 'strength', 'calm'],
    desc: 'From basic to advanced. Postures are held slowly so you find proper alignment with the breath.',
    wa: 'Namaste, I would like to ask about Hatha yoga at NIHY.',
  },
  {
    name: 'Iyengar yoga',
    tags: ['new', 'pain'],
    desc: 'Straps, blocks and ropes support every posture, ideal for stiff bodies and careful learners.',
    wa: 'Namaste, I would like to ask about Iyengar yoga at NIHY.',
  },
  {
    name: 'Power yoga',
    tags: ['weight', 'strength'],
    desc: 'A faster, stronger session that keeps you moving cleanly from posture to posture.',
    wa: 'Namaste, I would like to ask about Power yoga at NIHY.',
  },
  {
    name: 'Aerial yoga',
    tags: ['strength'],
    desc: 'Backbends and inversions supported in fabric hammocks hung from the yogshala ceiling.',
    wa: 'Namaste, I would like to ask about Aerial yoga at NIHY.',
  },
  {
    name: 'Kundalini yoga',
    tags: ['calm'],
    desc: 'Posture, breath work, and chanting brought together in one steady class.',
    wa: 'Namaste, I would like to ask about Kundalini yoga at NIHY.',
  },
  {
    name: 'Pranayama',
    tags: ['new', 'calm'],
    desc: 'Breath practices taught one step at a time, with clear instructions and precautions.',
    wa: 'Namaste, I would like to ask about Pranayama at NIHY.',
  },
  {
    name: 'Meditation',
    tags: ['new', 'calm'],
    desc: 'Guided sitting practice for people who find it hard to switch off.',
    wa: 'Namaste, I would like to ask about Meditation at NIHY.',
  },
  {
    name: 'Therapeutic yoga',
    tags: ['pain'],
    desc: "Gentle work for back pain, stiff joints, and heart health. Always share your doctor's advice first.",
    wa: 'Namaste, I would like to ask about Therapeutic yoga at NIHY.',
  },
  {
    name: 'Yoga for weight loss',
    tags: ['weight'],
    desc: 'Active classes built on consistency, stamina, and regular practice.',
    wa: 'Namaste, I would like to ask about Yoga for weight loss at NIHY.',
  },
  {
    name: 'Yoga for women',
    tags: ['new'],
    desc: 'Supportive group batches tailored for women at every stage of practice.',
    wa: 'Namaste, I would like to ask about Yoga for women at NIHY.',
  },
  {
    name: 'Yoga for men',
    tags: ['new'],
    desc: 'Focused group sessions for mobility, strength, and stress relief.',
    wa: 'Namaste, I would like to ask about Yoga for men at NIHY.',
  },
  {
    name: 'Couples yoga',
    tags: ['family'],
    desc: 'Partner postures built on shared balance, trust, and assisted stretching.',
    wa: 'Namaste, I would like to ask about Couples yoga at NIHY.',
  },
  {
    name: 'Yoga for kids',
    tags: ['family'],
    desc: 'Short, playful sessions full of movement, coordination, and calm breath.',
    wa: 'Namaste, I would like to ask about Yoga for kids at NIHY.',
  },
  {
    name: 'Home sessions',
    tags: ['home', 'family'],
    desc: 'A NIHY teacher comes to your house for one person or the whole family.',
    wa: 'Namaste, I would like to ask about Home yoga sessions in Jaipur.',
  },
];

export const REVIEWS = [
  {
    quote:
      '“Universe Yoga is a great place to learn and practice yoga. Mr. Prabhakar Shrivastava is a very knowledgeable and friendly yoga teacher who explains each asan clearly and helps everyone at their own pace.”',
    author: 'Smita Jalan, Google review',
  },
  {
    quote:
      '“The best part about Universe Yoga is that the focus is not just on fitness but on overall well-being. Prabhakar sir creates a positive learning environment where every asan is taught with proper technique.”',
    author: 'Anuradha Verma, Google review',
  },
  {
    quote:
      '“Prabhakar Shrivastava sir gives personal attention and makes every asan easy to understand. I feel more active, flexible, and healthier than before. Easily one of the best yoga classes in Jaipur.”',
    author: 'Bhumika Prajapati, Google review',
  },
  {
    quote:
      '“Universe Yoga is extremely well-run. Yoga Acharya Prabhakar Shrivastava teaches asans with clear explanation and steady guidance. My overall health and focus have improved since joining.”',
    author: 'Bhumika Vaishnav, Google review',
  },
  {
    quote:
      '“The sessions are well-structured, and Yoga Acharya Prabhakar Shrivastava teaches with patience and excellent knowledge. Highly recommended for anyone searching for proper yoga training in Jaipur.”',
    author: 'Anupama Verma, Google review',
  },
];

export const GALLERY_ITEMS = [
  {
    type: 'photo',
    src: '/img/aerial.avif',
    width: 1074,
    height: 796,
    alt: 'Aerial split upside down in an orange hammock',
  },
  {
    type: 'word',
    variant: 'gal-word-dark',
    value: '200h',
    label: 'Teacher training',
  },
  {
    type: 'photo',
    src: '/img/stage.avif',
    width: 935,
    height: 488,
    alt: 'NIHY students performing cobra pose on a public stage lined with marigolds',
  },
  {
    type: 'word',
    variant: 'gal-word-red',
    value: '4.9',
    label: '61 Google reviews',
  },
  {
    type: 'photo',
    src: '/img/acro.avif',
    width: 1074,
    height: 798,
    alt: 'Partner balance yoga inside the Sodala yogshala',
  },
  {
    type: 'photo',
    src: '/img/wall.avif',
    width: 1074,
    height: 797,
    alt: 'Five students practising a supported backbend along the wall',
    lazy: true,
  },
  {
    type: 'photo',
    src: '/img/straps.avif',
    width: 712,
    height: 398,
    alt: 'Students deepening a seated backbend with yoga straps',
    lazy: true,
  },
  {
    type: 'word',
    variant: 'gal-word-grey',
    value: '2015',
    label: 'Sodala, Jaipur',
  },
  {
    type: 'photo',
    src: '/img/hall.avif',
    width: 1075,
    height: 799,
    alt: 'Group seated forward bend session led by NIHY in a large hall',
    lazy: true,
  },
];

export const CONTACT_TOPICS = [
  '200 Hours TTC',
  '3 Months Certification',
  'Classes at the yogshala',
  'Home sessions',
  'Volunteer membership',
  'Life membership',
  'Something else',
];
