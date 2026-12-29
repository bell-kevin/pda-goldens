// Everything on the site that changes from time to time.
// Edit it here, save, and the site rebuilds itself in a minute or two.
// Keep the quote marks around the words, and the comma at the end of each line.

export const contact = {
  name: 'PDA Goldens',
  phone: '801-458-0261',
  email: 'pdagoldens@gmail.com',
  town: 'North Ogden, Utah',
  // Put the full address between the quotes and the link shows up in the footer.
  facebook: '',
  instagram: '',
};

// While this list is empty, the site asks people to get in touch about litters.
// To announce one, copy the example, take off the two slashes on each line and fill it in.
export const litters = [
  // {
  //   parents: 'Molly and Blitz',
  //   when: 'Expected in March 2027',
  //   price: '$2,000',
  // },
];

// For example '$500'. While it is empty, the site says to ask.
export const deposit = '';

export const dogs = [
  {
    id: 'molly',
    name: 'Molly',
    registered: "PDA's Good Golly Miss Molly",
    parents: 'Ruby and Charlie',
    akc: '2021',
    testing: 'Clear on DNA and OFA testing',
    about: [
      "Molly is the gorgeous female we kept from Ruby's last litter. She is petite, super sweet and full of energy. She found her first tennis ball at about 4 weeks, and it has never left her side.",
      'This little lady has the most gorgeous face, and when she looks at you with those big brown eyes, you just melt. We are thrilled with the gorgeous puppies from our Molly and Huck cross, and we look forward to more of these amazing puppies in the future.',
    ],
  },
  {
    id: 'kerley',
    name: 'Kerley',
    registered: "PDA's Kerley Go For The Gold",
    parents: 'Kona and Charlie',
    akc: '2022',
    testing: 'Clear on DNA and OFA testing',
    about: [
      'Kerley is our big goofy girl, as sweet as she is gorgeous. With Kona as her mother, we knew she would be a fun addition. Her mellow personality makes her seem much older than she is.',
      'We are so excited to see her gorgeous puppies.',
    ],
  },
  {
    id: 'kona',
    name: 'Kona',
    registered: "PDA's Kona By Day Ghost By Night",
    parents: 'Ruby and Haven',
    akc: '2018',
    retired: true,
    about: [
      "Kona has been such a gift to our family. She was one of twelve puppies born in Ruby's first litter. She loves everybody and always has a big smile on her face. Not only does she have the best personality, she has also produced 5 litters of puppies just as amazing as she is.",
      'Kona is now spayed and is loving her life with our family. She still loves to play ball with the younger girls and crawl on our laps for attention.',
    ],
  },
  {
    id: 'ruby',
    name: 'Ruby',
    registered: "PDA's Rubies Are Red",
    akc: '2015',
    retired: true,
    about: [
      'My beautiful girl Ruby: I am not sure I can find the words to express how much she means to our family. This lovely lady is the Golden that started it all. Ruby is patient and kind, and loves everyone and every dog she meets.',
      'She has been the matriarch of my Golden family and has produced 5 gorgeous litters. I see little pieces of her wonderful personality in each of our puppies. Ruby still loves to help with our litters and is now affectionately "Grandma Ruby".',
    ],
  },
];

// Change this to true when the site may show up in Google and other search engines.
// While it is false, anyone with the link can open the site, but searches leave it out.
export const listed = false;

// The address the site is published at.
export const address = 'https://bell-kevin.github.io/pda-goldens/';
