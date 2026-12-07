import { RuntimePersistenceError } from './RuntimePersistence'

type Environment = Readonly<Record<string, string | undefined>>

export type RuntimePostgresConfig =
  | { readonly connectionString: string }
  | { readonly host: string; readonly port: number; readonly database: string; readonly user: string; readonly password?: string }

export function readRuntimePostgresConfig(env: Environment): RuntimePostgresConfig {
  const url = env.RUNTIME_DATABASE_URL
  const host = env.RUNTIME_DATABASE_HOST
  const port = env.RUNTIME_DATABASE_PORT
  const database = env.RUNTIME_DATABASE_NAME
  const user = env.RUNTIME_DATABASE_USER
  const password = env.RUNTIME_DATABASE_PASSWORD
  const separateValues = [host, port, database, user, password]
  if (url !== undefined) {
    if (!/^postgres(?:ql)?:\/\/\S+$/i.test(url) || separateValues.some((value) => value !== undefined)) {
      throw new RuntimePersistenceError('invalid_configuration')
    }
    return { connectionString: url }
  }
  if (host === undefined || !host.trim() || database === undefined || !database.trim()
    || user === undefined || !user.trim() || port === undefined || !/^\d+$/.test(port)
    || Number(port) < 1 || Number(port) > 65535
    || (password !== undefined && password.length === 0)) {
    throw new RuntimePersistenceError('invalid_configuration')
  }
  return { host, port: Number(port), database, user, ...(password === undefined ? {} : { password }) }
}
