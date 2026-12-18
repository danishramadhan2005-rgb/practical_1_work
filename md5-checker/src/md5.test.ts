import { describe, expect, it } from 'vitest'
import {
  computeMd5,
  hashesEqual,
  normalizeHash,
  isValidMd5,
  validateFile,
  MAX_FILE_SIZE,
  CHUNK_SIZE,
} from './md5'

// Известные значения MD5
const MD5_EMPTY = 'd41d8cd98f00b204e9800998ecf8427e'
const MD5_ABC = '900150983cd24fb0d6963f7d28e17f72'

const makeFile = (text: string) => new File([text], 'test.txt')

describe('Контрольные испытания (работа 1)', () => {
  it('1. Пустой файл -> d41d8cd9...', async () => {
    expect(await computeMd5(makeFile(''))).toBe(MD5_EMPTY)
  })

  it('2. Файл с текстом abc -> 90015098...', async () => {
    expect(await computeMd5(makeFile('abc'))).toBe(MD5_ABC)
  })

  it('3. Изменённый файл (abd) даёт другой хеш и не совпадает с эталоном', async () => {
    const h = await computeMd5(makeFile('abd'))
    expect(h).not.toBe(MD5_ABC)
    expect(hashesEqual(h, MD5_ABC)).toBe(false)
  })

  it('4. Некорректный ввод отклоняется', () => {
    expect(isValidMd5('')).toBe(false)
    expect(isValidMd5('123')).toBe(false)
    expect(isValidMd5('z'.repeat(32))).toBe(false) // не hex
    expect(isValidMd5(MD5_ABC + '0')).toBe(false) // 33 символа
    expect(isValidMd5(MD5_ABC)).toBe(true)
    expect(isValidMd5('  ' + MD5_ABC.toUpperCase() + '  ')).toBe(true) // регистр и пробелы
  })

  it('4а. Нормализация убирает пробелы по краям и внутри, приводит к нижнему регистру', () => {
    expect(normalizeHash('  D41D8CD9 8F00B204E9800998ECF8427E  ')).toBe(MD5_EMPTY)
  })

  it('5. Файл не выбран -> проверка файла возвращает ошибку (кнопка при этом недоступна)', () => {
    expect(validateFile(null)).toBe('Сначала выберите файл.')
  })
})

describe('Дополнительные задания', () => {
  it('Ограничение размера: слишком большой файл отклоняется', () => {
    const big = { size: MAX_FILE_SIZE + 1 } as File
    expect(validateFile(big)).toMatch(/слишком большой/)
  })

  it('Вычисление по частям даёт тот же результат, что и целиком', async () => {
    const data = 'x'.repeat(CHUNK_SIZE * 2 + 123) // больше двух частей
    const file = new File([data], 'big.bin')
    const progress: number[] = []
    const chunked = await computeMd5(file, (p) => progress.push(p))
    const whole = (await import('spark-md5')).default.hash(data)
    expect(chunked).toBe(whole)
    expect(progress[progress.length - 1]).toBe(100)
  })
})
