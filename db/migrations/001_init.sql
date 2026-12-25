CREATE TABLE games (
  id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title        text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 120),
  category     text NOT NULL CHECK (category IN ('strategy', 'family', 'party', 'coop', 'duel')),
  description  text NOT NULL DEFAULT '',
  players_min  integer NOT NULL CHECK (players_min BETWEEN 1 AND 99),
  players_max  integer NOT NULL CHECK (players_max BETWEEN 1 AND 99),
  minutes      integer NOT NULL CHECK (minutes BETWEEN 1 AND 1440),
  age_min      integer NOT NULL CHECK (age_min BETWEEN 0 AND 99),
  created_at   timestamptz NOT NULL DEFAULT now(),
  CHECK (players_min <= players_max)
);
CREATE UNIQUE INDEX games_title_unique ON games (lower(title));

-- Комплект: по этому списку дежурный проверяет коробку при возврате
CREATE TABLE game_parts (
  id        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  game_id   integer NOT NULL REFERENCES games (id) ON DELETE CASCADE,
  name      text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  quantity  integer NOT NULL CHECK (quantity BETWEEN 1 AND 9999),
  position  integer NOT NULL DEFAULT 0
);
CREATE INDEX game_parts_game ON game_parts (game_id, position);

-- «На руках» здесь не хранится: это следует из открытой выдачи
CREATE TABLE copies (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  game_id       integer NOT NULL REFERENCES games (id),
  inventory_no  text NOT NULL CHECK (length(btrim(inventory_no)) BETWEEN 1 AND 20),
  status        text NOT NULL DEFAULT 'ready' CHECK (status IN ('ready', 'service', 'lost', 'retired')),
  note          text NOT NULL DEFAULT '',
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX copies_inventory_unique ON copies (lower(inventory_no));
CREATE INDEX copies_game ON copies (game_id);

CREATE TABLE members (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  card_no     text NOT NULL CHECK (length(btrim(card_no)) BETWEEN 1 AND 20),
  name        text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  contact     text NOT NULL DEFAULT '',
  blocked     boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX members_card_unique ON members (lower(card_no));

CREATE TABLE loans (
  id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  copy_id      integer NOT NULL REFERENCES copies (id),
  member_id    integer NOT NULL REFERENCES members (id),
  issued_at    timestamptz NOT NULL DEFAULT now(),
  due_on       date NOT NULL,
  renewals     integer NOT NULL DEFAULT 0 CHECK (renewals BETWEEN 0 AND 1),
  returned_at  timestamptz,
  outcome      text CHECK (outcome IN ('complete', 'incomplete', 'lost')),
  return_note  text NOT NULL DEFAULT '',
  CHECK ((returned_at IS NULL) = (outcome IS NULL)),
  CHECK (outcome IS NULL OR outcome = 'complete' OR length(btrim(return_note)) > 0)
);
-- Одна коробка не может быть на руках у двоих
CREATE UNIQUE INDEX loans_one_open_per_copy ON loans (copy_id) WHERE returned_at IS NULL;
CREATE INDEX loans_open_member ON loans (member_id) WHERE returned_at IS NULL;
CREATE INDEX loans_issued ON loans (issued_at DESC);
