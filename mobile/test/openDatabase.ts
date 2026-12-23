import { DatabaseSync } from 'node:sqlite';
// @ts-ignore: node runs the TypeScript file directly
import { prepareDatabase } from '../src/database.ts';

/** The part of expo-sqlite that the app uses, on top of Node's own SQLite. */
export async function openDatabase(sqlite = new DatabaseSync(':memory:')) {
  const db = {
    execAsync: async (sql: string) => sqlite.exec(sql),
    runAsync: async (sql: string, params: any[]) => sqlite.prepare(sql).run(...params),
    getFirstAsync: async (sql: string, params: any[] = []) =>
      sqlite.prepare(sql).get(...params) ?? null,
    getAllAsync: async (sql: string, params: any[] = []) =>
      sqlite.prepare(sql).all(...params).map(row => ({ ...row })),
  } as any;
  await prepareDatabase(db);
  return db;
}
