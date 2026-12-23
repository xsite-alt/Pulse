const english=new URLSearchParams(location.search).get('lang')==='en'
const languageButton=document.getElementById('lang')
languageButton.textContent=english?'RU':'EN'
languageButton.onclick=()=>{
 const url=new URL(location.href)
 url.searchParams.set('lang',english?'ru':'en')
 location.assign(url.href)
}
const dictionary={
 'Закрепи микшер поверх окон.':'Keep the mixer on top.',
 'Заглуши Pulse во время игры.':'Mute Pulse while gaming.',
 'Поделись звуком коротким кодом.':'Share a sound preset with a short code.',
 '4.9 · Микшер поверх окон':'4.9 · Floating mixer',
 'Нажми «Поверх» в микшере. Ctrl + Shift + 8 отключает и возвращает звук, Ctrl + Shift + 9 временно приглушает его. В разделе «Эквалайзер → Пресеты» можно скопировать код настроек звука.':'Click Float in the mixer. Ctrl + Shift + 8 toggles mute, Ctrl + Shift + 9 temporarily lowers the volume. Copy a sound code from EQ → Presets.',
 'Умный':'Smart',
 'Выровняй громкость разных роликов.':'Even out volume between videos.',
 'Сделай диалоги разборчивее.':'Bring dialogue forward.',
 'Попробуй «Кинозал» в наушниках.':'Try Theater on headphones.',
 '4.6 · Кино в наушниках':'4.6 · Cinema for headphones',
 'Открой «Эффекты → Кино». Для начала попробуй «Кинозал». Отдельно настрой диалоги и пространство. Если ролики звучат по-разному, включи умную стабилизацию.':'Open Effects → Cinema and try Theater. Adjust dialogue and space separately. Enable smart leveling to even out volume between videos.',
 '4.3 · Звук и оформление':'4.3 · Sound and appearance',
 'Попробуй шкалу «На слух», настрой ширину панели и выбери одну из 12 тем.':'Try perceptual volume, adjust popup width and choose from 12 themes.',
 'Выбери шкалу громкости.':'Choose a volume curve.',
 'Настрой ширину панели.':'Set the popup width.',
 'Сравни 12 тем в галерее.':'Compare 12 themes in the gallery.',
 "Сохраняй сцены микшера.": "Save mixer scenes.", "Находи вкладки по названию.": "Find tabs by title.", "Приглушай всё в пять раз одним нажатием.": "Dim connected tabs to one fifth in one click.", "Настрой музыку, стрим и видео отдельно. Сохрани их громкость в сцену и возвращай весь микс одним нажатием.": "Set music, streams and videos separately. Save their levels in a scene and recall the mix in one click.", "4.0 · Сцены микшера": "4.0 · Mixer scenes", "Сохраняй громкость нескольких сайтов вместе. Сравни уровни перед применением, отмени переключение или временно приглуши весь микс.": "Save levels for multiple sites together. Preview changes, undo a scene or temporarily dim the mix.", "Подстрой мелодию и ритм, сохрани сцену и измени ползунки.": "Adjust melody and beat, save a scene, then change the sliders.", "Сохранить сцену": "Save scene", "Применить": "Apply",'Конфиденциальность':'Privacy',"Не удаляй и не переноси папку Pulse. Без неё расширение перестанет работать. Если папка пропала, верни её или распакуй ZIP по прежнему пути. Нажми круглую стрелку на карточке Pulse в chrome://extensions. Если карточки нет, повтори шаг 3.": "Keep the Pulse folder in place. If it goes missing, restore it or extract the ZIP to the original path. Click reload on the Pulse card at chrome://extensions. If the card is gone, repeat step 3.", "Частые проблемы": "Troubleshooting", "Скопировать адрес": "Copy address", "Открыть расширения": "Open Extensions", "01　Скачай и распакуй": "01　Download and extract", "Нажми «Скачать Pulse 4.9». Открой загрузки Chrome (Ctrl + J) и покажи ZIP в папке. В Windows нажми на архив правой кнопкой → «Извлечь все». Выбери постоянное место, например «Документы».": "Click Download Pulse 4.9. Open Chrome downloads (Ctrl + J) and show the ZIP in its folder. In Windows, right-click it, choose Extract All and select a permanent location such as Documents.", "02　Открой расширения": "02　Open Extensions", "В Chrome нажми Ctrl + L, вставь chrome://extensions и нажми Enter. Справа вверху включи «Режим разработчика».": "In Chrome press Ctrl + L, paste chrome://extensions and press Enter. Turn on Developer mode at the top right.", "03　Подключи Pulse": "03　Load Pulse", "Слева вверху нажми «Загрузить распакованное расширение». Выбери папку Pulse, в которой виден manifest.json. Нажми на пазл рядом с адресной строкой и закрепи Pulse кнопкой с булавкой.": "Click Load unpacked at the top left. Select the Pulse folder containing manifest.json. Open the puzzle icon next to the address bar and pin Pulse.", "Pulse не появился": "Pulse is missing", "Проверь карточку на chrome://extensions. Если её нет, повтори шаг 3. В архиве всего проекта с GitHub нужна папка extension.": "Check chrome://extensions. If there is no card, repeat step 3. For a GitHub source archive select the extension folder.", "Не видно значка": "No toolbar icon", "Включи Pulse на карточке расширения. Нажми на пазл в Chrome и на булавку рядом с Pulse.": "Enable Pulse on its card, then click the puzzle icon and pin Pulse.", "Chrome предупреждает о режиме разработчика": "Chrome shows a developer mode warning", "Так Chrome предупреждает о ручной установке. Проверь источник архива. Если установку запретил администратор, обратись к нему.": "Check that the archive came from the project. If your administrator blocks manual installation, contact them.", "После перезапуска сбросилась громкость": "Volume reset after restarting", "Проверь профиль Chrome. В Pulse открой «Настройки → Сайт» и выбери «Последний %» или сохрани профиль кнопкой закладки и выбери «Профиль». Открой Pulse один раз в новой вкладке. Если пропали и темы, проверь, что не удалял расширение. Восстанови настройки из JSON, если сохранил копию. Правила сайтов создай заново.": "Check your Chrome profile. In Settings → Site select Last % or save a profile with the bookmark button and select Profile. Open Pulse once in the new tab. If themes are missing too, check whether Pulse was removed. Import a saved JSON backup if available and recreate site rules.",
 '12 тем, включая Aurora, Pearl, Sunset и Forest. Тёмное, светлое и системное оформление доступны отдельно. Акцент задаёт цвет кнопок и шкалы.':'12 themes including Aurora, Pearl, Sunset and Forest. Dark, Light and System are separate options. Accent sets the button and slider color.',
 'При первой установке максимум равен 300%. В разделе «Все настройки → Звук → Максимум» можно выбрать до 600%.':'The default maximum is 300%. Choose up to 600% in All settings → Sound → Maximum.',
 'Возвращай громкость сайта.':'Restore site volume.','Приглушай музыку на время видео.':'Lower music during videos.','Попробуй новый микшер в студии.':'Try the updated studio mixer.',
 '3.5 · Музыка и видео':'3.5 · Music and video','3.4 · Память сайта':'3.4 · Site memory',
 'Открой на вкладке с музыкой «Настройки → Сайт». Выбери 30% для фона. Запусти видео в другой вкладке, затем поставь его на паузу. Музыка плавно вернётся к прежней громкости.':'In the music tab, open Settings → Site. Set background music to 30%. Play a video in another tab and pause it. The music fades back in.',
 'Выбери «Последний %» или «Профиль». В новой вкладке открой Pulse один раз, чтобы вернуть настройки. У каждой вкладки остаётся свой регулятор.':'Select Last volume or Profile. Open Pulse once on a new tab to restore settings. Each tab keeps independent controls.',
 'Приглушить мелодию до 30%':'Lower melody to 30%',
 'Подобрать звук':'Find my sound','Сравни варианты в мастере звука.':'Compare sounds in guided setup.',
 'Перенеси пресет с телефона по коду.':'Transfer your preset from your phone with a code.',
 'Сохрани копию прежних файлов перед установкой.':'Download the previous files before installing.',
 '↓ Скачать копию прежних файлов':'↓ Download previous files',
 'Профили хранятся в Chrome. До обновления их можно сохранить через «Экспорт JSON» в настройках Pulse.':'Profiles are stored in Chrome. Save them before updating with Export JSON in Pulse settings.',
 '3.0 · Мастер звука':'3.0 · Guided sound setup','Выбери устройство и стиль, сравни три варианта звучания и сохрани свой код.':'Choose your device and style, compare three sound options and save your code.',

 'Видео перед сном':'Wind down with a video','Поставь таймер на 5–120 минут. Звук вкладки плавно затихнет за последние 10 секунд.':'Set a 5–120 minute sleep timer. The tab fades out over the final 10 seconds.',
 'Любимый альбом':'Your favorite album','Сохрани отдельные профили для стримов и музыки на одном сайте. Быстро верни последний из них одним нажатием.':'Save different profiles for music and streams on the same site. Recall the last one with a click.',
 'Общий уровень':'Master volume',
 '3.3 · Звук и оформление':'3.3 · Sound and appearance','Удерживай плюс или минус для плавной регулировки. Попробуй четыре новых пресета и посмотри, насколько стабилизация меняет громкость. Выбери Carbon, Silver или Frost.':'Hold plus or minus to change volume. Try four new presets and see live stabilization gain. Choose Carbon, Silver or Frost.',
 'Удерживай плюс или минус.':'Hold plus or minus.','Сравни четыре новых пресета.':'Compare four new presets.','Попробуй Carbon, Silver и Frost.':'Try Carbon, Silver and Frost.',
 'Главная':'Overview','Обновиться до 4.9':'Update to 4.9','Pulse 4.9 для Chrome':'Pulse 4.9 for Chrome',
 'Каждой вкладке':'Every tab,','свой звук.':'its own sound.',
 'Убавь музыку, чтобы расслышать стрим. Усиль тихое видео до 300% и сохрани любимые настройки для каждого сайта.':'Turn down your music to hear a stream. Boost quiet videos up to 300% and save your settings for each site.',
 'Скачать Pulse 4.9':'Download Pulse 4.9','▶ Послушать демо':'▶ Listen to demo',
 'Бесплатно · Без рекламы · Открытый код · Chrome 116+ на ПК':'Free · Ad-free · Open source · Desktop Chrome 116+',
 'Демо микшера':'Mixer preview','Шкала для примера. Живой звук — в студии ниже.':'Visual preview. Try real audio in the studio below.',
 'Послушай разницу.':'Hear the difference.',
 'Запусти трек или открой свою запись. Файл останется на устройстве. Меняй звук и сравнивай с оригиналом кнопкой A/B.':'Play the demo or open your own track. Your file stays on this device. Adjust the sound and use A/B to compare it with the original.',
 '▶ Слушать':'▶ Play','Свой трек':'Open track','Демо':'Demo','Громкость демо':'Demo volume','Эффекты':'Effects','Сбросить эффекты':'Reset effects','Эквалайзер':'Equalizer','Голос':'Voice','Бас':'Bass','Музыка':'Music','Ровно':'Flat','Скачать пресет ↓':'Download preset ↓',
 'В Pulse открой «Эквалайзер → Пресеты → Импорт».':'In Pulse, open Equalizer → Presets → Import.',
 'Стабилизация':'Stabilization','Громкость демотрека меняется каждые несколько секунд. Включи стабилизацию, чтобы сгладить перепады.':'The demo changes volume every few seconds. Turn on stabilization to smooth out the differences.',
 'Универсальный':'Universal','Речь':'Speech','Микшер демотрека':'Demo mixer','Настрой мелодию и ритм отдельно. В расширении так же можно управлять подключёнными вкладками.':'Mix melody and rhythm separately. In Pulse, control your connected tabs the same way.',
 'Мелодия':'Melody','Ритм':'Beat','Соло мелодии':'Solo melody',
 'Выбери свою тему.':'Choose your theme.','Попробуй восемь вариантов оформления на панели громкости вверху страницы.':'Try eight color themes on the volume panel at the top of the page.',
 'Посмотреть панель ↑':'Preview the panel ↑','История Pulse':'Pulse releases','2.8 · Студия звука':'2.8 · Sound studio','Пять эффектов, новые темы, демотрек и обмен пресетами между сайтом и расширением.':'Five effects, new themes, a demo track and presets that work in the extension.',
 '2.5 · Профили и микшер':'2.5 · Profiles and mixer','Общий уровень громкости, несколько профилей сайта и кривая эквалайзера.':'Master volume, multiple site profiles and an interactive EQ curve.',
 '2.0 · Отдельное окно':'2.0 · Separate window','Микшер открывается рядом с видео. В разделе «Звук» есть моно и таймер сна.':'Open the mixer next to a video. Find mono and a sleep timer in Sound.',
 'Понравилось? Скачивай Pulse.':'Like it? Get Pulse.','Открой первый ролик и настрой звук под себя.':'Play a video and make it sound just right.',
 'Скачать для Chrome':'Download for Chrome','Уже есть Pulse? Обновиться до 4.9 →':'Already have Pulse? Update to 4.9 →',
 'Как установить Pulse':'How to install Pulse','01　Распакуй архив':'01　Extract the ZIP','Оставь папку Pulse в постоянном месте. Внутри должен быть manifest.json.':'Keep the Pulse folder in a permanent location. It should contain manifest.json.',
 '02　Открой расширения':'02　Open Extensions','Вставь адрес в Chrome и включи режим разработчика.':'Paste the address in Chrome and enable Developer mode.',
 'Скопировать chrome://extensions':'Copy chrome://extensions','03　Подключи Pulse':'03　Load Pulse','Нажми «Загрузить распакованное расширение», выбери папку Pulse и закрепи значок.':'Click Load unpacked, select the Pulse folder and pin the icon.',
 'Обновление для Chrome':'Chrome extension update','Что нового в 4.9':'New in 4.9','Настрой пять эффектов и сравни звучание.':'Adjust five effects and compare the sound.','Выбери тему от Arctic до OLED.':'Choose a theme from Arctic to OLED.','Перенеси пресет из студии в расширение.':'Import a studio preset into the extension.',
 '01　Папка':'01　Folder','02　Проверка':'02　Review','03　Готово':'03　Done','Проверить версию расширения':'Check installed version','Изменения по файлам':'File changes','Другая папка':'Other folder','Как найти папку Pulse?':'Where is the Pulse folder?',
 'Открой':'Open',', включи режим разработчика и нажми «Подробнее» у Pulse. Сверь путь и выбери папку с файлом manifest.json. Если папку удалили, создай пустую по прежнему пути.':', enable Developer mode and open Details for Pulse. Choose the folder containing manifest.json. If deleted, recreate the empty folder at the same path.',
 'Открыть chrome://extensions ↗︎':'Open chrome://extensions ↗︎','Работает локально · Без отправки файлов':'Runs locally · No uploads','Обновление и восстановление':'Update and repair','← К скачиванию':'← Download',
 'Выбери папку Pulse':'Choose your Pulse folder','Укажи папку установленного расширения. Сначала проверим версию и состав файлов.':'Select the installed extension folder. Pulse will check its version and files first.',
 'Установлено':'Installed','После проверки':'Pending','Доступно':'Available','Выбрать папку Pulse':'Choose Pulse folder','До подтверждения установки файлы останутся без изменений.':'Files stay unchanged until you confirm.',
 'Проверь папку':'Check folder','Выбрать ещё раз':'Try again','Файлы Pulse 4.9 целы':'Pulse 4.9 verified','Файлы обновлены':'Files updated','Переустановка не требуется. Если Chrome показывает старую версию, проверь путь и перезагрузи Pulse.':'No reinstall needed. Check the path and reload Pulse if Chrome shows an older version.',
 'Открой chrome://extensions и нажми круглую стрелку на карточке Pulse. Повторно загружать папку не нужно.':'Go to chrome://extensions and click Reload on the Pulse card. No need to load the folder again.',
 'Папка':'Folder','Версия на диске':'Version on disk','Проверено':'Verified','Вставь адрес в строку Chrome. Перезагрузка остановит текущую обработку звука. Сохранённые профили останутся в браузере.':'Paste the address in Chrome. Reloading ends active audio processing. Your profiles stay in Chrome.',
 'Восстановить Pulse?':'Repair Pulse?','Обновить до 4.9?':'Update to 4.9?','Проверь папку и версию перед записью.':'Check the folder and version before installing.',
 'Старая версия не определена. Убедись, что выбрана прежняя папка Pulse.':'Unknown previous version. Make sure this is the original Pulse folder.',
 'Не найдено':'Missing','Новая версия':'New version','Добавить / заменить':'Add / replace','Восстановить Pulse':'Repair Pulse','Установить 4.9':'Install 4.9','Локальные правки заменяемых файлов будут потеряны. Профили Chrome сохранятся.':'Local edits to replaced files will be lost. Your Chrome profiles will be kept.',
 'Светлая тема':'Light theme','Сменить тему':'Switch theme','Тише':'Quieter','Громче':'Louder','Демонстрация умной шкалы':'Smart volume preview',
 'Адрес скопирован':'Address copied','Установка…':'Installing…',
 'Выбор папки недоступен. Открой сайт в настольном Chrome или скачай ZIP на главной и замени файлы в прежней папке Pulse.':'Open this page in desktop Chrome or download the ZIP and replace files in the original folder.'
}
function localize(v){
 if(!english)return v
 return Object.hasOwn(dictionary,v)?dictionary[v]:v.replace(' из ',' of ')
}
if(english){
 document.documentElement.lang='en'
 const root=document.querySelector('main')
 function translate(n){
   if(n.nodeType===3){
     const old=n.data.trim()
     if(old&&Object.hasOwn(dictionary,old))n.data=n.data.replace(old,dictionary[old])
   }else if(n.nodeType===1){
     for(const a of ['title','aria-label'])if(n.hasAttribute(a))n.setAttribute(a,localize(n.getAttribute(a)))
     n.childNodes.forEach(translate)
   }
 }
 translate(root)
 new MutationObserver(events=>events.forEach(e=>e.addedNodes.forEach(translate))).observe(document.getElementById('updater'),{subtree:true,childList:true})
}
