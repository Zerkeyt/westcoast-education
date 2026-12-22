
export const subscriptionPrice = 299;
// Varje lektions audio-fält pekar på en färdig WAV-fil i assets/lessons/.
// narration är textunderlaget för inspelningen. Ljudspelaren finns i pages/learn.html.
export const onDemandCourses = [
  {
    id: 'od-web',
    title: 'HTML som betyder något',
    category: 'Webbutveckling',
    price: 399,
    image: 'assets/course-web.svg',
    teacher: 'Westcoast studio',
    description: 'En kort introduktion till semantisk HTML. Lyssna, läs och prova själv.',
    lessons: [
      {
        id: 'structure',
        title: 'Ett dokument med struktur',
        preview: true,
        audio: 'assets/lessons/html-structure.wav',
        narration:
          'Welcome to this short introduction to semantic HTML. HTML describes the meaning and structure of a web page. Start with a document type, an HTML element, a head, and a body. The head contains metadata such as the page title. The body contains the content visitors read. Use one main element for the primary content. A header can introduce the site, and a nav element groups important navigation links. A footer contains information about the page or site. These elements do not automatically create a layout. Their purpose is to communicate structure to browsers and assistive technology. Your exercise is to sketch a page with a header, navigation, main content, and footer. Ask yourself what each section means before you choose how it should look.',
        text: 'HTML beskriver sidans betydelse och struktur. Dokumentet har en head med metadata och en body med innehåll. Använd main för huvudinnehållet, header för introduktion, nav för viktiga navigationslänkar och footer för sidfot. Elementen ger struktur; CSS bestämmer layouten.',
        exercise:
          'Skissa en sida med header, nav, main och footer. Beskriv vad varje del betyder innan du funderar på utseendet.',
      },
      {
        id: 'interaction',
        title: 'Länkar, knappar och rubriker',
        preview: false,
        audio: 'assets/lessons/html-interaction.wav',
        narration:
          'A link takes the visitor to another location. A button performs an action. This difference matters to keyboard users and assistive technology. Use an anchor with an href for navigation. Use a button for submitting a form or opening a panel. Avoid making a clickable div when a native element already exists. Headings describe the outline of a document. Choose heading levels by their place in the structure, not by their default size. Labels connect form controls with their meaning. A placeholder is not a replacement for a label because it disappears when the visitor types. Your exercise is to inspect a small form. Add a visible label to each input, give the submit button a clear name, and navigate the entire form using only your keyboard.',
        text: 'En länk navigerar och en knapp utför en handling. Välj a med href för navigering och button för åtgärder. Rubriknivåer ska följa innehållets struktur. Formulärfält behöver synliga etiketter; platshållartext ersätter inte en label.',
        exercise:
          'Bygg ett formulär med namn och e-post. Ge fälten etiketter och navigera genom hela formuläret med Tab och Enter.',
      },
    ],
  },
  {
    id: 'od-js',
    title: 'JavaScript: arrayer i praktiken',
    category: 'Programmering',
    price: 499,
    image: 'assets/course-code.svg',
    teacher: 'Westcoast studio',
    description:
      'Förstå hur map och filter hjälper dig att omvandla data till användbara gränssnitt.',
    lessons: [
      {
        id: 'arrays',
        title: 'Samla och omvandla data',
        preview: true,
        audio: 'assets/lessons/js-arrays.wav',
        narration:
          'An array is an ordered collection of values. A course catalogue can be represented as an array of objects. Each object might have a title, a price, and a category. The map method creates a new array by applying a function to each item. For example, mapping a list of courses to their titles produces an array of strings. Map is useful when every input should produce one output. It does not automatically make a deep copy of objects. If your callback returns an existing object, both arrays still refer to that same object. Prefer creating a new object when you intend to change a value without changing the original. Your exercise is to create three course objects and use map to produce a list of their titles.',
        text: 'En array är en ordnad samling värden. Ett kursutbud kan vara en array med objekt. Metoden map skapar en ny array med ett resultat per element. Den gör inte automatiskt djupa kopior av objekt.',
        exercise:
          'Skapa tre kursobjekt med title och price. Använd courses.map(course => course.title) för att hämta titlarna.',
      },
      {
        id: 'filter',
        title: 'Hitta rätt med filter',
        preview: false,
        audio: 'assets/lessons/js-filter.wav',
        narration:
          'The filter method creates a new array containing the items that pass a condition. The callback should return a truthy value for items you want to keep. To show affordable courses, compare each course price with a budget. To combine several conditions, use logical and when every condition must be satisfied. Search text should usually be trimmed and compared using a consistent letter case. Keep filtering separate from rendering so the same logic can be tested without a browser. Remember that an empty result is a normal outcome, not necessarily an error. Give the visitor a helpful message when nothing matches. Your exercise is to filter your three courses by price and then by a search term. Try a search term that matches nothing and decide what the interface should display.',
        text: 'filter behåller de element som klarar ett villkor. Kombinera villkor med && när samtliga måste vara uppfyllda. Normalisera söktext med trim och gemener. Håll filtrering skild från rendering och visa ett begripligt tomt resultat.',
        exercise:
          'Filtrera dina kurser med courses.filter(course => course.price <= 500). Lägg sedan till ett sökvillkor för titeln.',
      },
    ],
  },
  {
    id: 'od-design',
    title: 'Design med tydlig riktning',
    category: 'Design',
    price: 349,
    image: 'assets/course-design.svg',
    teacher: 'Westcoast studio',
    description:
      'Träna ditt öga för visuell hierarki och gör gränssnitt som är lättare att förstå.',
    lessons: [
      {
        id: 'hierarchy',
        title: 'Visa vad som är viktigast',
        preview: true,
        audio: 'assets/lessons/design-hierarchy.wav',
        narration:
          'Visual hierarchy helps people understand what to look at first. Size, spacing, contrast, and position all influence attention. Start by identifying the main task on a page. Give that task a clear heading and a primary action. If every element is equally bold, nothing stands out. White space is not wasted space. It separates groups and makes relationships easier to see. Keep related information close together and leave more space between different sections. Use a small, consistent set of text sizes instead of inventing a new size for every block. Your exercise is to sketch a course card with a title, description, price, and action. Decide which element should be noticed first, and use spacing and typography to support that choice.',
        text: 'Visuell hierarki hjälper besökaren att se vad som är viktigast. Storlek, avstånd, kontrast och placering styr uppmärksamheten. Gruppera sådant som hör ihop och använd ett begränsat antal textstorlekar.',
        exercise:
          'Skissa ett kurskort med titel, beskrivning, pris och knapp. Bestäm läsordningen och motivera dina val.',
      },
      {
        id: 'feedback',
        title: 'Återkoppling som hjälper',
        preview: false,
        audio: 'assets/lessons/design-feedback.wav',
        narration:
          'A good interface tells people what happened and what they can do next. After a successful booking, show a clear confirmation and a link to the booking history. When a form contains an error, explain which field needs attention and how to fix it. Do not rely on colour alone to communicate a problem. Combine colour with meaningful text. Preserve the information the visitor already entered whenever possible. Loading, empty, success, and error states are all part of the design. Think through these states before implementing the happy path. Your exercise is to design three states for a search page: results found, no results, and a temporary loading state. Write the actual messages rather than leaving placeholder text.',
        text: 'Ett gränssnitt behöver tydlig återkoppling vid lyckade handlingar, fel och tomma resultat. Förklara vad som hänt och vad användaren kan göra härnäst. Förlita dig inte enbart på färg och bevara redan ifyllda uppgifter.',
        exercise:
          'Skriv meddelanden för tre lägen i en kurssökning: träffar, inga träffar och laddning. Gör nästa steg tydligt.',
      },
    ],
  },
];

export const getOnDemandCourse = (id) => onDemandCourses.find((course) => course.id === id);
