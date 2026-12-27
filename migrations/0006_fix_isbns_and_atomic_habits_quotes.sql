-- Corrections to published summaries.

-- ISBNs written without quotes were read as numbers and stored with a decimal.
UPDATE books SET isbn = substr(isbn, 1, length(isbn) - 2) WHERE isbn LIKE '%.0';

-- Wrong check digit, or a number that belongs to no edition or to another book.
UPDATE books SET isbn = '9780399165245' WHERE slug = 'a-mind-for-numbers';
UPDATE books SET isbn = '9780061723759' WHERE slug = 'bounce';
UPDATE books SET isbn = '9780142000281' WHERE slug = 'getting-things-done';
UPDATE books SET isbn = '9780671027032' WHERE slug = 'how-to-win-friends-and-influence-people';
UPDATE books SET isbn = '9780374611996' WHERE slug = 'meditations-for-mortals';
UPDATE books SET isbn = '9781578645015' WHERE slug = 'poor-charlies-almanack';
UPDATE books SET isbn = '9780465074877' WHERE slug = 'rest';
UPDATE books SET isbn = '9780857197689' WHERE slug = 'the-psychology-of-money';

-- Atomic Habits: one quote had other words than the book, and no source was
-- found for the last one.
UPDATE books SET
  content = replace(replace(content,
    'The habit needs to be established before it can be improved. The focus should be on frequency, not intensity.',
    'A habit must be established before it can be improved.'),
    char(10) || char(10) || '> "People think that when you decide to change your life, the magic moment is the moment of decision. But actually the magic moment is the moment of adherence to the process." — James Clear', ''),
  section_quotes = replace(replace(section_quotes,
    'The habit needs to be established before it can be improved. The focus should be on frequency, not intensity.',
    'A habit must be established before it can be improved.'),
    char(10) || char(10) || '> "People think that when you decide to change your life, the magic moment is the moment of decision. But actually the magic moment is the moment of adherence to the process." — James Clear', ''),
  updated_at = '2026-12-27'
WHERE slug = 'atomic-habits';

UPDATE book_translations SET
  content = replace(replace(content,
    'O hábito precisa ser estabelecido antes de ser melhorado. O foco deve estar na frequência, não na intensidade.',
    'Um hábito precisa ser estabelecido antes de poder ser melhorado.'),
    char(10) || char(10) || '> "As pessoas acham que, quando você decide mudar de vida, o momento mágico é o da decisão. Mas, na verdade, o momento mágico é o da adesão ao processo." — James Clear', ''),
  section_quotes = replace(replace(section_quotes,
    'O hábito precisa ser estabelecido antes de ser melhorado. O foco deve estar na frequência, não na intensidade.',
    'Um hábito precisa ser estabelecido antes de poder ser melhorado.'),
    char(10) || char(10) || '> "As pessoas acham que, quando você decide mudar de vida, o momento mágico é o da decisão. Mas, na verdade, o momento mágico é o da adesão ao processo." — James Clear', ''),
  updated_at = '2026-12-27'
WHERE slug = 'atomic-habits' AND language = 'pt';

UPDATE book_translations SET
  content = replace(replace(content,
    'El hábito debe establecerse antes de poder mejorarse. El foco debe estar en la frecuencia, no en la intensidad.',
    'Un hábito debe establecerse antes de poder mejorarse.'),
    char(10) || char(10) || '> "La gente cree que, cuando decides cambiar tu vida, el momento mágico es el de la decisión. Pero en realidad el momento mágico es el de la adhesión al proceso." — James Clear', ''),
  section_quotes = replace(replace(section_quotes,
    'El hábito debe establecerse antes de poder mejorarse. El foco debe estar en la frecuencia, no en la intensidad.',
    'Un hábito debe establecerse antes de poder mejorarse.'),
    char(10) || char(10) || '> "La gente cree que, cuando decides cambiar tu vida, el momento mágico es el de la decisión. Pero en realidad el momento mágico es el de la adhesión al proceso." — James Clear', ''),
  updated_at = '2026-12-27'
WHERE slug = 'atomic-habits' AND language = 'es';
