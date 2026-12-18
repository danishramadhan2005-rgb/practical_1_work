import SparkMD5 from 'spark-md5'

// Максимальный размер файла (дополнительное задание: ограничение размера)
export const MAX_FILE_SIZE = 100 * 1024 * 1024 // 100 МБ

// Размер одной части при вычислении по частям (дополнительное задание)
export const CHUNK_SIZE = 2 * 1024 * 1024 // 2 МБ

// MD5 — это ровно 32 шестнадцатеричных символа (0-9, a-f)
const MD5_PATTERN = /^[0-9a-f]{32}$/

// Приводим введённую строку к единому виду: убираем пробелы (и по краям, и внутри),
// делаем строчные буквы
export function normalizeHash(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, '')
}

// Проверка формата: 32 символа, только 0-9 и a-f
export function isValidMd5(input: string): boolean {
  return MD5_PATTERN.test(normalizeHash(input))
}

// Сравнение двух хешей без учёта регистра и лишних пробелов
export function hashesEqual(a: string, b: string): boolean {
  return normalizeHash(a) === normalizeHash(b)
}

// Проверка файла перед вычислением. Возвращает текст ошибки или null
export function validateFile(file: File | null): string | null {
  if (!file) return 'Сначала выберите файл.'
  if (file.size > MAX_FILE_SIZE) {
    return `Файл слишком большой: ${(file.size / 1024 / 1024).toFixed(1)} МБ. Максимум — ${MAX_FILE_SIZE / 1024 / 1024} МБ.`
  }
  return null
}

// Вычисление MD5 по частям: файл читается кусками по CHUNK_SIZE,
// поэтому память не расходуется на весь файл сразу.
// onProgress получает число от 0 до 100.
export async function computeMd5(
  file: Blob,
  onProgress?: (percent: number) => void,
): Promise<string> {
  const spark = new SparkMD5.ArrayBuffer()
  const total = file.size

  // Пустой файл: цикл ниже не выполнится, и вернётся хеш пустых данных
  for (let offset = 0; offset < total; offset += CHUNK_SIZE) {
    const chunk = file.slice(offset, Math.min(offset + CHUNK_SIZE, total))
    spark.append(await chunk.arrayBuffer())
    onProgress?.(Math.round((Math.min(offset + CHUNK_SIZE, total) / total) * 100))
  }
  onProgress?.(100)
  return spark.end()
}
