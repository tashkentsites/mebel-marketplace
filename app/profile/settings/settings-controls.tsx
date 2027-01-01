'use client'

import { useLanguage } from '@/components/language-switcher'
import { useThemeChoice } from '@/components/theme-toggle'
import { chooseTheme, type Theme, type ThemeChoice } from '@/lib/theme'

function Segmented<T extends string>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="segmented flex">
      {options.map(([key, label]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>{label}</button>
      ))}
    </div>
  )
}

/** Язык меняется сразу и запоминается на год. */
export function LanguageSetting() {
  const { code, choose } = useLanguage()
  return <Segmented value={code as 'ru' | 'uz'} onChange={choose} options={[['ru', 'Русский'], ['uz', "O'zbekcha"]]} />
}

/** Светлое, тёмное или как в телефоне. */
export function ThemeSetting({ initial }: { initial: Theme }) {
  const choice = useThemeChoice(initial)
  return (
    <Segmented<ThemeChoice>
      value={choice}
      onChange={chooseTheme}
      options={[['light', 'Светлое'], ['dark', 'Тёмное'], ['system', 'Как в системе']]}
    />
  )
}
