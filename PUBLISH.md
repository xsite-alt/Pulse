# Публикация Pulse

## Первая загрузка через браузер

1. Распакуй архив репозитория и открой [xsite-alt/Pulse](https://github.com/xsite-alt/Pulse). Выбери **uploading an existing file** для пустого репозитория или **Add file → Upload files**.
2. Перетащи содержимое архива в корень репозитория. В корне должны находиться README.md, CHANGELOG.md, PUBLISH.md и папки extension, docs, tools, tests. Папку-обёртку и сам архив загружать не нужно.
3. Подтверди **Commit changes** в ветку main. Открой [Settings → Pages](https://github.com/xsite-alt/Pulse/settings/pages), выбери **Deploy from a branch → main → /docs → Save**.
4. После публикации проверь [сайт](https://xsite-alt.github.io/Pulse/), скачивание ZIP и раздел обновления. Регистр буквы P важен для адреса сайта.
5. В [Settings → General](https://github.com/xsite-alt/Pulse/settings) найди **Social preview → Edit → Upload an image** и выбери docs/assets/pulse.jpg. Для ссылок на сайт эта обложка уже прописана в метаданных HTML.
6. В **About** можно указать ссылку сайта и описание «Расширение для Chrome с микшером вкладок, эквалайзером и стабилизацией громкости».

## Следующие версии

Если получен полный готовый пакет проекта, загрузи его изменённые файлы с сохранением путей. Веб-загрузка не удаляет файлы, исчезнувшие из нового пакета. Храни старые версии ZIP, пока на них ссылаются пользователи.

При самостоятельной разработке используй Python 3.9+ и Node.js 18+. Внеси изменения в extension, обнови версию manifest.json, подписи в popup.html и README.txt. В tools/site.template.html обнови номер выпуска, подписи, условие поддержки старых версий и список изменений. В README.md обнови ссылки, добавь запись в CHANGELOG.md.

Запусти из корня проекта в Windows PowerShell

```powershell
node tests/mixer.cjs
node tests/level.cjs
node tests/settings.cjs
py -3 tools/build.py
```

Сборка создаёт docs/index.html, docs/assets/favicon.png, ZIP и автономный обновлятор в docs/downloads. Файлы внутри ZIP берутся из верхнего уровня extension. При изменении домена обнови ссылки, адрес обложки, matches в manifest.json и проверку отправителя в worker.js.

Проверь обновление на копии старой папки. Открой два видео, заглуши одно, верни звук и проверь, что ранее отключённые вкладки остались без звука. Затем загрузи исходники и свежую папку docs одним коммитом. GitHub Pages обновит сайт. Локальные копии расширения пользователи обновляют самостоятельно.
