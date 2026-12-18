import { useRef, useState } from 'react'
import type { DragEvent, FormEvent } from 'react'
import {
  computeMd5,
  hashesEqual,
  isValidMd5,
  validateFile,
  MAX_FILE_SIZE,
} from './md5'

// Результат проверки: совпало, не совпало, или проверка ещё не запускалась
type Verdict = 'match' | 'mismatch' | null

function App() {
  // Состояние формы
  const [file, setFile] = useState<File | null>(null)
  const [expected, setExpected] = useState('')
  const [dragging, setDragging] = useState(false)

  // Состояние результата
  const [actual, setActual] = useState('')
  const [verdict, setVerdict] = useState<Verdict>(null)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState(0)
  const [busy, setBusy] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)

  // Кнопка проверки недоступна, пока не выбран файл и не введена сумма
  // (требование 2 из задания), а также во время вычисления
  const buttonDisabled = !file || !expected.trim() || busy

  // Сбрасываем результат, когда пользователь меняет файл или хеш
  function clearResult() {
    setActual('')
    setVerdict(null)
    setError('')
    setProgress(0)
  }

  function selectFile(f: File | null) {
    setFile(f)
    clearResult()
  }

  // Перетаскивание файла (дополнительное задание)
  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragging(false)
    const dropped = e.dataTransfer.files[0]
    if (dropped) selectFile(dropped)
  }

  // Кнопка «Сбросить» (дополнительное задание)
  function reset() {
    setFile(null)
    setExpected('')
    clearResult()
    if (inputRef.current) inputRef.current.value = ''
  }

  // Основное действие: проверить файл
  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    clearResult()

    // 1. Проверяем файл (выбран ли, не слишком ли большой)
    const fileError = validateFile(file)
    if (fileError) {
      setError(fileError)
      return
    }

    // 2. Проверяем формат введённого хеша
    if (!isValidMd5(expected)) {
      setError('Некорректный MD5: нужно ровно 32 символа (цифры 0–9 и буквы a–f).')
      return
    }

    // 3. Вычисляем MD5 файла и сравниваем
    try {
      setBusy(true)
      const hash = await computeMd5(file as File, setProgress)
      setActual(hash)
      setVerdict(hashesEqual(hash, expected) ? 'match' : 'mismatch')
    } catch {
      setError('Не удалось прочитать файл. Попробуйте выбрать его ещё раз.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="card">
      <h1>Проверка целостности файла (MD5)</h1>
      <p className="hint">
        Выберите файл и введите ожидаемую контрольную сумму. Приложение
        вычислит MD5 файла и сравнит её с введённой.
      </p>

      <form onSubmit={onSubmit} noValidate>
        <div
          className={`drop ${dragging ? 'drop-active' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <input
            ref={inputRef}
            id="file"
            type="file"
            onChange={(e) => selectFile(e.target.files?.[0] ?? null)}
          />
          <label htmlFor="file">
            {file ? 'Выбрать другой файл' : 'Выберите файл или перетащите его сюда'}
          </label>
        </div>
        <p className="small">Максимальный размер: {MAX_FILE_SIZE / 1024 / 1024} МБ</p>

        {file && (
          <p className="file-info">
            Выбран файл: <strong>{file.name}</strong>
            <br />
            Размер: {file.size} байт
          </p>
        )}

        <label className="field" htmlFor="expected">
          Ожидаемый MD5
        </label>
        <input
          id="expected"
          type="text"
          value={expected}
          placeholder="например, 900150983cd24fb0d6963f7d28e17f72"
          onChange={(e) => {
            setExpected(e.target.value)
            clearResult()
          }}
          autoComplete="off"
          spellCheck={false}
        />

        <div className="buttons">
          <button type="submit" disabled={buttonDisabled}>
            {busy ? 'Вычисление…' : 'Проверить'}
          </button>
          <button type="button" className="secondary" onClick={reset} disabled={busy}>
            Сбросить
          </button>
        </div>
      </form>

      {busy && (
        <progress value={progress} max={100} aria-label="Ход вычисления" />
      )}

      {error && (
        <p className="msg error" role="alert">
          {error}
        </p>
      )}

      {actual && (
        <div className="result">
          <p>
            Вычисленный MD5: <code>{actual}</code>
          </p>
          {verdict === 'match' && (
            <p className="msg ok">Контрольные суммы совпадают. Файл не изменён.</p>
          )}
          {verdict === 'mismatch' && (
            <p className="msg error">
              Контрольные суммы не совпадают. Файл изменён или повреждён.
            </p>
          )}
        </div>
      )}
    </main>
  )
}

export default App
