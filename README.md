# Нумероскоп

Приложение пифагорейской нумерологии: веб (PWA) и Android.

## Возможности

- **По дате рождения** — число жизненного пути и число дня рождения с трактовками.
- **По имени** — число судьбы (выражения), число души (гласные), число личности (согласные). Поддерживаются кириллица и латиница.
- **Совместимость** — процент совместимости двух людей по числам жизненного пути и судьбы с текстовым выводом.
- **Матрица Пифагора** — психоматрица 3×3 по методу Александрова: рабочие числа, ячейки 1–9, строки, столбцы и диагонали.
- **Прогноз** — личный год, личный месяц и личный день на выбранную дату.

Мастер-числа 11, 22 и 33 не сворачиваются.

## Стек

Vite, React, TypeScript, vite-plugin-pwa (манифест и service worker), Capacitor (Android).

## Запуск

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Android

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

APK: `android/app/build/outputs/apk/debug/app-debug.apk`. Нужны Android SDK 34 и JDK 17.

## Структура

- `src/lib/numerology.ts` — расчёты
- `src/lib/meanings.ts` — трактовки на русском
- `src/App.tsx` — экраны и нижняя навигация
- `android/` — проект Capacitor для Android
