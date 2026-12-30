/* ============================================================
   TITZE'S: UPCOMING SPECIALS & EVENTS
   This is the only file to edit when the restaurant has a new special.
   Add a block to the list; the homepage does the rest: it sorts by date,
   shows the announcement under the hero, and takes everything down by itself
   when the day is over in Elizabeth, IL (America/Chicago).

   title        required   full name, as customers should read it
   date         required   'YYYY-MM-DD'
   text         required   one or two short sentences
   photo        required   file in specials/ (landscape, about 1600 px wide)
   photoSmall   optional   the same photo about 900 px wide, for phones
   photoAlt     required   what the photo shows
   occasion     optional   the first words of the title, set as a small line of their own
   endDate      optional   last day, when it runs more than one day
   startTime, endTime  optional   '5 PM', '9 PM'
   price        optional   '$24.99'
   phone        optional   another number to call; the bar's own number is used without it
   illustrative optional   true = small "Photo for illustration" note on the picture
   featured     optional   true = also in the announcement under the hero
   headline     optional   the announcement's big line
   dailySpecial optional   true = also takes that day's place on the Daily Specials board, for the
                           week before it, then the regular special for that weekday comes back
   published    required   false = saved but not shown
   expires      optional   last day it is shown, 'YYYY-MM-DD' (without it: the last day of the event)

   Leave out what the restaurant has not confirmed. Nothing is shown for it.
   ============================================================ */
window.TITZES_EVENTS=[
  {
    title:"New Year's Eve Prime Rib Special",
    occasion:"New Year's Eve",
    date:'2026-12-31',
    text:"Celebrate New Year's Eve at Titze's with our Prime Rib Special. Join us on December 31 and end the year with a delicious meal.",
    photo:'nye-prime-rib.webp',
    photoSmall:'nye-prime-rib-900.webp',
    photoAlt:'A thick slice of prime rib on a white plate in a warmly lit dining room',
    illustrative:true,
    featured:true,
    dailySpecial:true,
    headline:"Celebrate the New Year at Titze's!",
    published:true,
    expires:'2026-12-31'
  },
  {
    title:"New Year's Day Breakfast Buffet",
    occasion:"New Year's Day",
    date:'2027-01-01',
    text:"Start the new year off right at Titze's! Join us on New Year's Day for our Breakfast Buffet.",
    photo:'nyd-breakfast-buffet.webp',
    photoSmall:'nyd-breakfast-buffet-900.webp',
    photoAlt:'A plate of eggs, bacon, sausage and toast in front of buffet pans in warm light',
    illustrative:true,
    featured:true,
    dailySpecial:true,
    headline:"Celebrate the New Year at Titze's!",
    published:true,
    expires:'2027-01-01'
  }
];

/* DAILY SPECIALS BOARD: the regular special for each weekday.
   null = nothing confirmed yet, the board says "Special coming soon".
   A photo named mon.jpg, tue.jpg ... in specials/ shows by itself on a day that has a special. */
window.TITZES_DAILY={
  mon:null,
  tue:{title:'Taco Tuesday',text:'Tacos every Tuesday.',tag:'Every week',items:['Tacos with the fixings','Nacho platter','Cold beer']},
  wed:null,
  thu:null,
  fri:{title:'Fish Fry',text:'Fish every Friday.',tag:'Every week',items:['Fried fish','Fries or tots','Cold drinks']},
  sat:null,
  sun:null
};
