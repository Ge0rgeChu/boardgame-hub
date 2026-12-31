import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
export const rooms = sqliteTable(
  "rooms",
  {
    code: text("code").primaryKey(),
    state: text("state").notNull(),
    revision: integer("revision").notNull().default(0),
    updatedAt: integer("updated_at").notNull(),
    creator: text("creator").notNull(),
  },
  (t) => [index("rooms_creator_updated").on(t.creator, t.updatedAt)],
);
