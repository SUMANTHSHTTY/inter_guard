import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export function createDatabase(filename=':memory:') {
  const connection=new DatabaseSync(filename);
  connection.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');
  connection.exec('CREATE TABLE IF NOT EXISTS local_migrations (name TEXT PRIMARY KEY NOT NULL)');
  const migrationName='0000_initial';
  if(!connection.prepare('SELECT name FROM local_migrations WHERE name=?').get(migrationName)){
    const sql=readFileSync(fileURLToPath(new URL('../drizzle/0000_initial.sql',import.meta.url)),'utf8');
    connection.exec('BEGIN');
    try{connection.exec(sql);connection.prepare('INSERT INTO local_migrations (name) VALUES (?)').run(migrationName);connection.exec('COMMIT');}
    catch(error){connection.exec('ROLLBACK');throw error;}
  }
  return {
    close(){connection.close();},
    prepare(sql){
      const stmt=connection.prepare(sql);let parameters=[];
      return {bind(...values){parameters=values;return this;},async all(){return {results:stmt.all(...parameters)};},async first(){return stmt.get(...parameters)||null;},async run(){const r=stmt.run(...parameters);return {success:true,meta:{changes:Number(r.changes)}};}};
    }
  };
}
