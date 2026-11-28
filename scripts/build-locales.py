#!/usr/bin/env python3
"""Source of the UI text in all nine languages.

Edit the table below, then run `python3 scripts/build-locales.py` to rewrite
extension/_locales/<locale>/messages.json. `--check` only verifies that the generated
files are up to date (used by CI) and exits with status 1 if they are not.

Each row is one message; the order of its entries is LOCALES
(ko, en, ja, zh_CN, zh_TW, de, fr, es, pt_BR). $1 and $2 are substitutions.
A button name in square brackets must match the `saveCurrent` or `addAccount` message of that language.
extDesc is the store summary and must stay within 132 characters.
"""
import json
import pathlib
import sys

LOCALES = ["ko", "en", "ja", "zh_CN", "zh_TW", "de", "fr", "es", "pt_BR"]

M = {
    # ---- manifest ----
    "extDesc": [
        "Riot 계정의 Xbox Game Pass 연동을 관리합니다. 연결된 계정을 찾아 주고, 로그아웃 없이 계정을 바꿔 연결을 옮길 수 있습니다. (비공식 도구)",
        "Manage the Xbox Game Pass link on your Riot accounts. Finds the linked account and switches without signing out. (Unofficial)",
        "Riot アカウントの Xbox Game Pass 連携を管理します。連携中のアカウントを見つけ、ログアウトせずに切り替えて連携を移せます。（非公式ツール）",
        "管理 Riot 账号的 Xbox Game Pass 关联。找出已关联的账号，无需退出登录即可切换账号、转移关联。（非官方工具）",
        "管理 Riot 帳號的 Xbox Game Pass 連結。找出已連結的帳號，不必登出即可切換帳號、轉移連結。（非官方工具）",
        "Verwaltet die Xbox-Game-Pass-Verknüpfung deiner Riot-Konten: findet das verknüpfte Konto, Kontowechsel ohne Abmeldung. (Inoffiziell)",
        "Gérez le lien Xbox Game Pass de vos comptes Riot : repère le compte lié et change de compte sans déconnexion. (Non officiel)",
        "Gestiona el vínculo de Xbox Game Pass de tus cuentas de Riot: encuentra la cuenta vinculada y cambia sin cerrar sesión. (No oficial)",
        "Gerencie o vínculo do Xbox Game Pass das suas contas Riot: encontra a conta vinculada e alterna sem sair da conta. (Não oficial)",
    ],
    # ---- popup: static text ----
    "loading": ["불러오는 중…", "Loading…", "読み込み中…", "加载中…", "載入中…", "Wird geladen…", "Chargement…", "Cargando…", "Carregando…"],
    "scanTitle": [
        "전체 계정 확인 (Game Pass 연결 찾기)", "Check all accounts (find the Game Pass link)", "すべてのアカウントを確認（Game Pass 連携を探す）",
        "检查所有账号（查找 Game Pass 关联）", "檢查所有帳號（尋找 Game Pass 連結）", "Alle Konten prüfen (Game-Pass-Verknüpfung finden)",
        "Vérifier tous les comptes (trouver le lien Game Pass)", "Comprobar todas las cuentas (buscar el vínculo con Game Pass)",
        "Verificar todas as contas (encontrar o vínculo com o Game Pass)",
    ],
    "labelGamePass": ["Game Pass 연결", "Game Pass link", "Game Pass 連携", "Game Pass 关联", "Game Pass 連結", "Game-Pass-Verknüpfung", "Lien Game Pass", "Vínculo con Game Pass", "Vínculo com o Game Pass"],
    "labelAccounts": ["계정", "Accounts", "アカウント", "账号", "帳號", "Konten", "Comptes", "Cuentas", "Contas"],
    "memoPlaceholder": [
        "메모 (선택) — 예: 본계, 연습용", "Note (optional), e.g. main, practice", "メモ（任意）例: メイン、練習用", "备注（可选），如：大号、练习号", "備註（選填），如：本帳、練習用",
        "Notiz (optional), z. B. Haupt, Übung", "Note (facultatif), ex. : principal, entraînement", "Nota (opcional), p. ej.: principal, práctica", "Nota (opcional), ex.: principal, treino",
    ],
    "saveCurrent": ["현재 계정 저장", "Save current", "アカウントを保存", "保存当前账号", "儲存目前帳號", "Konto speichern", "Enregistrer", "Guardar cuenta", "Salvar conta"],
    "addAccount": ["계정 추가", "Add account", "アカウントを追加", "添加账号", "新增帳號", "Konto hinzufügen", "Ajouter un compte", "Añadir cuenta", "Adicionar conta"],
    "memoSave": ["저장", "Save", "保存", "保存", "儲存", "Speichern", "Enregistrer", "Guardar", "Salvar"],
    "memoCancel": ["취소", "Cancel", "キャンセル", "取消", "取消", "Abbrechen", "Annuler", "Cancelar", "Cancelar"],
    "disclaimer": [
        "비공식 도구 · Riot Games 및 Microsoft와 무관 · 세션은 이 기기에만 저장",
        "Unofficial tool · Not affiliated with Riot Games or Microsoft · Sessions stay on this device",
        "非公式ツール · Riot Games、Microsoft とは無関係 · セッションはこの端末にのみ保存",
        "非官方工具 · 与 Riot Games 和 Microsoft 无关 · 会话仅保存在本设备",
        "非官方工具 · 與 Riot Games 和 Microsoft 無關 · 工作階段僅儲存在本裝置",
        "Inoffizielles Tool · Keine Verbindung zu Riot Games oder Microsoft · Sitzungen bleiben auf diesem Gerät",
        "Outil non officiel · Sans lien avec Riot Games ni Microsoft · Les sessions restent sur cet appareil",
        "Herramienta no oficial · Sin relación con Riot Games ni Microsoft · Las sesiones se guardan solo en este dispositivo",
        "Ferramenta não oficial · Sem vínculo com a Riot Games ou a Microsoft · As sessões ficam só neste dispositivo",
    ],
    # ---- popup: account rows ----
    "noInfo": ["정보 없음", "No info", "情報なし", "无信息", "無資訊", "Keine Angaben", "Aucune info", "Sin datos", "Sem dados"],
    "tapToLoad": [
        "눌러서 정보 불러오기", "Click to load details", "クリックして情報を読み込む", "点击加载信息", "點擊載入資訊", "Klicken, um Details zu laden",
        "Cliquez pour charger les infos", "Haz clic para cargar los datos", "Clique para carregar os dados",
    ],
    "regionTitle": ["지역: $1", "Region: $1", "地域: $1", "地区：$1", "地區：$1", "Region: $1", "Région : $1", "Región: $1", "Região: $1"],
    "pillNow": ["사용 중", "In use", "使用中", "使用中", "使用中", "Aktiv", "Actif", "En uso", "Em uso"],
    "pillUnknown": ["미확인", "Unchecked", "未確認", "未检查", "未檢查", "Ungeprüft", "Non vérifié", "Sin comprobar", "Não verificada"],
    "pillOff": ["미연결", "Not linked", "未連携", "未关联", "未連結", "Nicht verknüpft", "Non lié", "Sin vincular", "Sem vínculo"],
    "errExpired": ["세션 만료", "Session expired", "セッション切れ", "会话已过期", "工作階段已過期", "Sitzung abgelaufen", "Session expirée", "Sesión caducada", "Sessão expirada"],
    "errFailed": ["확인 실패", "Check failed", "確認失敗", "检查失败", "檢查失敗", "Prüfung fehlgeschlagen", "Échec de la vérification", "Error al comprobar", "Falha na verificação"],
    "rowTitle": ["클릭해서 전환", "Click to switch", "クリックして切り替え", "点击切换", "點擊切換", "Klicken zum Wechseln", "Cliquez pour changer", "Haz clic para cambiar", "Clique para alternar"],
    "editMemo": ["메모 수정", "Edit note", "メモを編集", "编辑备注", "編輯備註", "Notiz bearbeiten", "Modifier la note", "Editar nota", "Editar nota"],
    "delete": ["삭제", "Delete", "削除", "删除", "刪除", "Löschen", "Supprimer", "Eliminar", "Excluir"],
    "deleteConfirm": ["삭제?", "Delete?", "削除？", "删除？", "刪除？", "Löschen?", "Supprimer ?", "¿Eliminar?", "Excluir?"],
    "deleted": ["$1 삭제됨", "Deleted $1", "$1 を削除しました", "已删除 $1", "已刪除 $1", "$1 gelöscht", "$1 supprimé", "$1 eliminada", "$1 excluída"],
    "memoEditPlaceholder": [
        "메모 (비우면 삭제)", "Note (leave empty to remove)", "メモ（空にすると削除）", "备注（留空则删除）", "備註（留空則刪除）", "Notiz (leer lassen zum Entfernen)",
        "Note (laisser vide pour retirer)", "Nota (déjala vacía para quitarla)", "Nota (deixe em branco para remover)",
    ],
    "listEmpty": [
        "계정을 저장하면 여기에 표시돼요", "Saved accounts appear here", "保存したアカウントがここに表示されます", "保存的账号会显示在这里", "儲存的帳號會顯示在這裡",
        "Gespeicherte Konten erscheinen hier", "Les comptes enregistrés apparaissent ici", "Las cuentas guardadas aparecen aquí", "As contas salvas aparecem aqui",
    ],
    "count": ["$1개", "$1", "$1件", "$1 个", "$1 個", "$1", "$1", "$1", "$1"],
    # ---- popup: header and Game Pass card ----
    "currentIs": ["현재 · $1", "Now · $1", "現在 · $1", "当前 · $1", "目前 · $1", "Jetzt · $1", "Actuel · $1", "Ahora · $1", "Agora · $1"],
    "currentUnsaved": [
        "현재 · 저장 안 된 계정", "Now · unsaved account", "現在 · 未保存のアカウント", "当前 · 未保存的账号", "目前 · 未儲存的帳號", "Jetzt · nicht gespeichertes Konto",
        "Actuel · compte non enregistré", "Ahora · cuenta sin guardar", "Agora · conta não salva",
    ],
    "notLoggedIn": ["로그인 안 됨", "Not signed in", "未ログイン", "未登录", "未登入", "Nicht angemeldet", "Non connecté", "Sin sesión iniciada", "Sem sessão iniciada"],
    "gpActive": ["Game Pass 활성", "Game Pass active", "Game Pass 有効", "Game Pass 已生效", "Game Pass 已生效", "Game Pass aktiv", "Game Pass actif", "Game Pass activo", "Game Pass ativo"],
    "xboxLinked": ["Xbox 연결됨", "Xbox linked", "Xbox 連携済み", "已关联 Xbox", "已連結 Xbox", "Xbox verknüpft", "Xbox lié", "Xbox vinculado", "Xbox vinculado"],
    "heroNoneTitle": [
        "연결된 계정을 찾지 못했어요", "No linked account found", "連携中のアカウントが見つかりません", "未找到已关联的账号", "找不到已連結的帳號", "Kein verknüpftes Konto gefunden",
        "Aucun compte lié trouvé", "No se encontró ninguna cuenta vinculada", "Nenhuma conta vinculada encontrada",
    ],
    "heroNoneBody": [
        "오른쪽 위 새로고침 버튼을 눌러 전체 계정을 확인하세요", "Use the refresh button at the top right to check all accounts",
        "右上の更新ボタンですべてのアカウントを確認してください", "点击右上角的刷新按钮检查所有账号", "點擊右上角的重新整理按鈕檢查所有帳號",
        "Prüfe alle Konten mit der Aktualisieren-Schaltfläche oben rechts", "Utilisez le bouton d’actualisation en haut à droite pour vérifier tous les comptes",
        "Usa el botón de actualizar de arriba a la derecha para comprobar todas las cuentas", "Use o botão de atualizar no canto superior direito para verificar todas as contas",
    ],
    "heroEmptyTitle": [
        "아직 저장된 계정이 없어요", "No saved accounts yet", "保存したアカウントはまだありません", "还没有保存的账号", "還沒有儲存的帳號", "Noch keine gespeicherten Konten",
        "Aucun compte enregistré", "Aún no hay cuentas guardadas", "Ainda não há contas salvas",
    ],
    "heroEmptyBody": [
        "[계정 추가]로 Riot에 로그인한 뒤 [현재 계정 저장]을 누르세요", "Use [Add account] to sign in to Riot, then press [Save current]", "［アカウントを追加］で Riot にログインし、［アカウントを保存］を押してください",
        "通过［添加账号］登录 Riot，然后点击［保存当前账号］", "透過［新增帳號］登入 Riot，然後點擊［儲存目前帳號］", "Melde dich über [Konto hinzufügen] bei Riot an und klicke dann auf [Konto speichern]",
        "Connectez-vous à Riot avec [Ajouter un compte], puis cliquez sur [Enregistrer]", "Inicia sesión en Riot con [Añadir cuenta] y pulsa [Guardar cuenta]", "Entre na Riot com [Adicionar conta] e clique em [Salvar conta]",
    ],
    # ---- progress text ----
    "switching": ["전환 중…", "Switching…", "切り替え中…", "正在切换…", "正在切換…", "Wechsle…", "Changement…", "Cambiando…", "Alternando…"],
    "saving": ["저장 중…", "Saving…", "保存中…", "正在保存…", "正在儲存…", "Speichere…", "Enregistrement…", "Guardando…", "Salvando…"],
    "scanning": [
        "전체 계정 확인 중… 팝업을 닫아도 계속 진행돼요", "Checking all accounts… this continues even if you close the popup",
        "すべてのアカウントを確認中… ポップアップを閉じても続行します", "正在检查所有账号… 关闭弹窗也会继续", "正在檢查所有帳號… 關閉彈出視窗也會繼續",
        "Prüfe alle Konten… läuft weiter, auch wenn du das Popup schließt", "Vérification de tous les comptes… elle continue même si vous fermez la fenêtre",
        "Comprobando todas las cuentas… sigue aunque cierres la ventana", "Verificando todas as contas… continua mesmo se você fechar a janela",
    ],
    "progressScan": ["확인 중… $1/$2", "Checking… $1/$2", "確認中… $1/$2", "正在检查… $1/$2", "正在檢查… $1/$2", "Prüfe… $1/$2", "Vérification… $1/$2", "Comprobando… $1/$2", "Verificando… $1/$2"],
    # ---- results (background.js returns these keys) ----
    "accountFallback": ["계정", "Account", "アカウント", "账号", "帳號", "Konto", "Compte", "Cuenta", "Conta"],
    "msgNotLoggedIn": [
        "로그인 상태가 아니에요. 먼저 Riot 계정에 로그인해 주세요.", "You are not signed in. Sign in to a Riot account first.",
        "ログインしていません。先に Riot アカウントにログインしてください。", "尚未登录。请先登录 Riot 账号。", "尚未登入。請先登入 Riot 帳號。",
        "Du bist nicht angemeldet. Melde dich zuerst bei einem Riot-Konto an.", "Vous n’êtes pas connecté. Connectez-vous d’abord à un compte Riot.",
        "No has iniciado sesión. Inicia sesión primero en una cuenta de Riot.", "Você não está conectado. Entre primeiro em uma conta Riot.",
    ],
    "msgSaved": ["$1 저장 완료.", "Saved $1.", "$1 を保存しました。", "已保存 $1。", "已儲存 $1。", "$1 gespeichert.", "$1 enregistré.", "$1 guardada.", "$1 salva."],
    "msgRefreshed": [
        "$1 세션을 갱신했어요.", "Refreshed the session for $1.", "$1 のセッションを更新しました。", "已更新 $1 的会话。", "已更新 $1 的工作階段。",
        "Sitzung für $1 aktualisiert.", "Session de $1 actualisée.", "Sesión de $1 actualizada.", "Sessão de $1 atualizada.",
    ],
    "msgNotFound": ["계정을 찾을 수 없어요.", "Account not found.", "アカウントが見つかりません。", "找不到该账号。", "找不到該帳號。", "Konto nicht gefunden.", "Compte introuvable.", "No se encontró la cuenta.", "Conta não encontrada."],
    "msgSwitched": [
        "$1(으)로 전환했어요.", "Switched to $1.", "$1 に切り替えました。", "已切换到 $1。", "已切換到 $1。", "Zu $1 gewechselt.", "Passage à $1 effectué.", "Has cambiado a $1.", "Você alternou para $1.",
    ],
    "msgSwitchFailed": [
        "$1: $2. 다시 로그인 후 저장해 주세요.", "$1: $2. Sign in again and save.", "$1: $2。ログインし直して保存してください。", "$1：$2。请重新登录后保存。", "$1：$2。請重新登入後儲存。",
        "$1: $2. Melde dich erneut an und speichere.", "$1 : $2. Reconnectez-vous puis enregistrez.", "$1: $2. Vuelve a iniciar sesión y guarda.", "$1: $2. Entre de novo e salve.",
    ],
    "msgXboxLinked": ["Xbox 연결: $1", "Linked to Xbox: $1", "Xbox 連携: $1", "已关联 Xbox：$1", "已連結 Xbox：$1", "Mit Xbox verknüpft: $1", "Lié à Xbox : $1", "Vinculada a Xbox: $1", "Vinculada ao Xbox: $1"],
    "msgNoXbox": [
        "Xbox에 연결된 계정이 없어요.", "No account is linked to Xbox.", "Xbox に連携中のアカウントはありません。", "没有已关联 Xbox 的账号。", "沒有已連結 Xbox 的帳號。",
        "Kein Konto ist mit Xbox verknüpft.", "Aucun compte n’est lié à Xbox.", "Ninguna cuenta está vinculada a Xbox.", "Nenhuma conta está vinculada ao Xbox.",
    ],
    "msgFailedCount": ["확인 실패 $1개", "$1 failed to check", "確認失敗 $1件", "$1 个检查失败", "$1 個檢查失敗", "$1 nicht prüfbar", "$1 en échec", "$1 sin comprobar", "$1 com falha"],
    "msgNewLogin": [
        "로그아웃 없이 세션을 비웠어요. 추가할 계정으로 로그인해 주세요.",
        "Cleared the session without signing out. Sign in to the account you want to add.",
        "ログアウトせずにセッションを消去しました。追加するアカウントでログインしてください。",
        "已在不退出登录的情况下清空会话。请登录要添加的账号。",
        "已在不登出的情況下清空工作階段。請登入要新增的帳號。",
        "Sitzung ohne Abmeldung geleert. Melde dich mit dem Konto an, das du hinzufügen möchtest.",
        "Session vidée sans déconnexion. Connectez-vous au compte à ajouter.",
        "Sesión vaciada sin cerrar sesión. Inicia sesión con la cuenta que quieres añadir.",
        "Sessão limpa sem sair da conta. Entre com a conta que deseja adicionar.",
    ],
    "msgError": ["오류: $1", "Error: $1", "エラー: $1", "错误：$1", "錯誤：$1", "Fehler: $1", "Erreur : $1", "Error: $1", "Erro: $1"],
    # ---- save on sign-in, confirmation page (saved.html) ----
    "autoSaveLabel": ["로그인하면 자동으로 저장", "Save automatically when I sign in", "ログインしたら自動で保存", "登录后自动保存", "登入後自動儲存", "Beim Anmelden automatisch speichern", "Enregistrer automatiquement à la connexion", "Guardar automáticamente al iniciar sesión", "Salvar automaticamente ao entrar"],
    "heroEmptyBodyAuto": [
        "[계정 추가]로 Riot에 로그인하면 자동으로 저장돼요", "Use [Add account] to sign in to Riot and the account is saved automatically", "［アカウントを追加］で Riot にログインすると自動で保存されます",
        "通过［添加账号］登录 Riot 后会自动保存", "透過［新增帳號］登入 Riot 後會自動儲存", "Melde dich über [Konto hinzufügen] bei Riot an, dann wird das Konto automatisch gespeichert",
        "Connectez-vous à Riot avec [Ajouter un compte] : le compte est enregistré automatiquement", "Inicia sesión en Riot con [Añadir cuenta] y la cuenta se guarda automáticamente", "Entre na Riot com [Adicionar conta] e a conta é salva automaticamente",
    ],
    "savedTitle": ["계정을 저장했어요", "Account saved", "アカウントを保存しました", "账号已保存", "帳號已儲存", "Konto gespeichert", "Compte enregistré", "Cuenta guardada", "Conta salva"],
    "savedLead": [
        "이제 SwapPass에서 클릭 한 번으로 이 계정으로 바꿀 수 있어요.", "You can now switch to this account in one click from SwapPass.", "これで SwapPass からワンクリックでこのアカウントに切り替えられます。",
        "现在可以在 SwapPass 中一键切换到此账号。", "現在可以在 SwapPass 中一鍵切換到此帳號。", "Du kannst jetzt in SwapPass mit einem Klick zu diesem Konto wechseln.",
        "Vous pouvez maintenant passer à ce compte en un clic depuis SwapPass.", "Ahora puedes cambiar a esta cuenta con un clic desde SwapPass.", "Agora você pode alternar para esta conta com um clique no SwapPass.",
    ],
    "savedCount": ["저장된 계정 $1개", "$1 saved accounts", "保存済みアカウント $1件", "已保存 $1 个账号", "已儲存 $1 個帳號", "$1 gespeicherte Konten", "$1 comptes enregistrés", "$1 cuentas guardadas", "$1 contas salvas"],
    "savedNoInfo": [
        "계정 정보는 아직 불러오지 못했어요. SwapPass 팝업의 새로고침 버튼을 누르면 채워져요.", "The account details could not be loaded yet. Use the refresh button in the SwapPass popup to fill them in.",
        "アカウント情報はまだ読み込めていません。SwapPass ポップアップの更新ボタンで読み込めます。", "账号信息尚未加载。点击 SwapPass 弹窗中的刷新按钮即可补全。", "帳號資訊尚未載入。點擊 SwapPass 彈出視窗中的重新整理按鈕即可補齊。",
        "Die Kontodaten konnten noch nicht geladen werden. Die Aktualisieren-Schaltfläche im SwapPass-Popup holt sie nach.", "Les informations du compte n’ont pas encore pu être chargées. Le bouton d’actualisation de la fenêtre SwapPass les récupère.",
        "Aún no se han podido cargar los datos de la cuenta. El botón de actualizar de la ventana de SwapPass los completa.", "Os dados da conta ainda não puderam ser carregados. O botão de atualizar da janela do SwapPass os preenche.",
    ],
    "savedGone": ["이 계정은 저장 목록에 없어요.", "This account is not in the saved list.", "このアカウントは保存リストにありません。", "此账号不在已保存列表中。", "此帳號不在已儲存清單中。", "Dieses Konto ist nicht in der gespeicherten Liste.", "Ce compte ne figure pas dans la liste enregistrée.", "Esta cuenta no está en la lista guardada.", "Esta conta não está na lista salva."],
    "savedAnother": ["다른 계정도 저장하기", "Save another account", "別のアカウントも保存する", "再保存一个账号", "再儲存一個帳號", "Weiteres Konto speichern", "Enregistrer un autre compte", "Guardar otra cuenta", "Salvar outra conta"],
    "savedAnotherHint": [
        "지금 로그인 상태를 비우고 Riot 로그인 화면을 열어요. 로그아웃은 하지 않으니 방금 저장한 계정은 그대로 남아요.",
        "This clears the current sign-in and opens the Riot sign-in page. It does not sign you out, so the account you just saved stays valid.",
        "現在のログイン状態を消去して Riot のログイン画面を開きます。ログアウトはしないので、保存したアカウントはそのまま残ります。",
        "这会清空当前登录状态并打开 Riot 登录页面。不会退出登录，刚保存的账号仍然有效。",
        "這會清空目前的登入狀態並開啟 Riot 登入頁面。不會登出，剛儲存的帳號仍然有效。",
        "Das leert die aktuelle Anmeldung und öffnet die Riot-Anmeldeseite. Du wirst nicht abgemeldet, das eben gespeicherte Konto bleibt gültig.",
        "Cela vide la session actuelle et ouvre la page de connexion de Riot. Vous n’êtes pas déconnecté, le compte que vous venez d’enregistrer reste valide.",
        "Esto vacía la sesión actual y abre la página de inicio de sesión de Riot. No cierra tu sesión, así que la cuenta que acabas de guardar sigue siendo válida.",
        "Isso limpa a sessão atual e abre a página de login da Riot. Você não é desconectado, então a conta que acabou de salvar continua válida.",
    ],
    "savedClose": ["닫기", "Close", "閉じる", "关闭", "關閉", "Schließen", "Fermer", "Cerrar", "Fechar"],
    "savedAutoHint": [
        "자동 저장은 SwapPass 팝업 아래의 스위치로 끌 수 있어요.", "You can turn automatic saving off with the switch at the bottom of the SwapPass popup.", "自動保存は SwapPass ポップアップ下部のスイッチでオフにできます。",
        "可以用 SwapPass 弹窗底部的开关关闭自动保存。", "可以用 SwapPass 彈出視窗底部的開關關閉自動儲存。", "Das automatische Speichern lässt sich mit dem Schalter unten im SwapPass-Popup ausschalten.",
        "L’enregistrement automatique se désactive avec l’interrupteur en bas de la fenêtre SwapPass.", "Puedes desactivar el guardado automático con el interruptor de la parte inferior de la ventana de SwapPass.",
        "Você pode desativar o salvamento automático com o botão na parte inferior da janela do SwapPass.",
    ],
    # ---- session lifetime hints (popup rows) ----
    "sessDays": ["$1일 뒤 만료", "Expires in $1 d", "あと$1日で期限切れ", "$1 天后过期", "$1 天後過期", "Läuft in $1 T. ab", "Expire dans $1 j", "Caduca en $1 d", "Expira em $1 d"],
    "sessToday": ["오늘 만료", "Expires today", "本日期限切れ", "今天过期", "今天過期", "Läuft heute ab", "Expire aujourd’hui", "Caduca hoy", "Expira hoje"],
    "sessDaysHint": [
        "저장된 로그인이 곧 만료돼요. 이 계정으로 한 번 전환하거나 전체 계정 확인을 하면 갱신돼요.",
        "The saved sign-in expires soon. Switch to this account once, or run the check on all accounts, to renew it.",
        "保存したログインがまもなく期限切れになります。このアカウントに一度切り替えるか、すべてのアカウントを確認すると更新されます。",
        "保存的登录即将过期。切换到此账号一次，或检查所有账号，即可续期。",
        "儲存的登入即將過期。切換到此帳號一次，或檢查所有帳號，即可續期。",
        "Die gespeicherte Anmeldung läuft bald ab. Wechsle einmal zu diesem Konto oder prüfe alle Konten, um sie zu erneuern.",
        "La session enregistrée expire bientôt. Passez une fois à ce compte, ou vérifiez tous les comptes, pour la renouveler.",
        "La sesión guardada caduca pronto. Cambia una vez a esta cuenta, o comprueba todas las cuentas, para renovarla.",
        "A sessão salva expira em breve. Alterne uma vez para esta conta, ou verifique todas as contas, para renová-la.",
    ],
    "sessTemp": ["임시 로그인", "Temporary sign-in", "一時ログイン", "临时登录", "臨時登入", "Temporäre Anmeldung", "Session temporaire", "Sesión temporal", "Sessão temporária"],
    "sessTempHint": [
        "이 로그인은 만료일이 없는 임시 세션이라 오래 유지되지 않을 수 있어요. Riot 로그인 화면에서 로그인 상태 유지를 체크하고 다시 로그인하면 더 오래가요.",
        "This sign-in is a temporary session with no expiry date and may not last long. Sign in again with \"Stay signed in\" checked on the Riot sign-in page to keep it longer.",
        "このログインは有効期限のない一時セッションのため、長く保持されない場合があります。Riot のログイン画面で「ログイン状態を保持」にチェックして再ログインすると長持ちします。",
        "此登录是没有到期日的临时会话，可能无法长期保持。在 Riot 登录页面勾选“保持登录状态”后重新登录，可保持更久。",
        "此登入是沒有到期日的臨時工作階段，可能無法長期保持。在 Riot 登入頁面勾選「保持登入狀態」後重新登入，可保持更久。",
        "Diese Anmeldung ist eine temporäre Sitzung ohne Ablaufdatum und hält möglicherweise nicht lange. Melde dich auf der Riot-Anmeldeseite mit „Angemeldet bleiben“ erneut an, damit sie länger hält.",
        "Cette connexion est une session temporaire sans date d’expiration et peut ne pas durer. Reconnectez-vous en cochant « Rester connecté » sur la page de connexion de Riot pour la garder plus longtemps.",
        "Este inicio de sesión es una sesión temporal sin fecha de caducidad y puede no durar. Vuelve a iniciar sesión marcando «Mantener la sesión iniciada» en la página de Riot para conservarla más tiempo.",
        "Este login é uma sessão temporária sem data de validade e pode não durar. Entre de novo marcando \"Manter conectado\" na página de login da Riot para mantê-la por mais tempo.",
    ],
    # ---- sign-in guide (guide.html), result on the confirmation page, hint on the Riot sign-in page (hint.js) ----
    "guideTitle": ["로그인 상태 유지를 체크해 주세요", "Tick “Stay signed in”", "「ログイン状態を保持」にチェックしてください", "请勾选“保持登录状态”", "請勾選「保持登入狀態」", "Bitte „Angemeldet bleiben“ ankreuzen", "Cochez « Rester connecté »", "Marca «Mantener la sesión iniciada»", "Marque “Manter conectado”"],
    "guideLead": [
        "Riot 로그인 화면에서 이 항목을 체크하고 로그인하면 저장한 계정이 오래 유지돼요. 체크하지 않으면 임시 로그인이 되어 금방 풀릴 수 있어요.",
        "Tick this box on the Riot sign-in page and the saved account keeps working for a long time. Without it the sign-in is temporary and may stop working soon.",
        "Riot のログイン画面でこの項目にチェックしてログインすると、保存したアカウントが長く使えます。チェックしないと一時ログインになり、すぐに切れることがあります。",
        "在 Riot 登录页面勾选此项后登录，保存的账号可以长期使用。不勾选则为临时登录，可能很快失效。",
        "在 Riot 登入頁面勾選此項後登入，儲存的帳號可以長期使用。不勾選則為臨時登入，可能很快失效。",
        "Kreuze dieses Feld auf der Riot-Anmeldeseite an, dann funktioniert das gespeicherte Konto lange. Ohne das Häkchen ist die Anmeldung nur temporär und kann bald ablaufen.",
        "Cochez cette case sur la page de connexion de Riot : le compte enregistré restera utilisable longtemps. Sans elle, la session est temporaire et peut cesser de fonctionner rapidement.",
        "Marca esta casilla en la página de inicio de sesión de Riot y la cuenta guardada seguirá funcionando mucho tiempo. Sin ella, la sesión es temporal y puede dejar de funcionar pronto.",
        "Marque esta caixa na página de login da Riot e a conta salva continuará funcionando por muito tempo. Sem ela, a sessão é temporária e pode parar de funcionar logo.",
    ],
    "guideMockId": ["아이디", "Username", "ユーザー名", "用户名", "使用者名稱", "Benutzername", "Nom d’utilisateur", "Nombre de usuario", "Nome de usuário"],
    "guideMockPw": ["비밀번호", "Password", "パスワード", "密码", "密碼", "Passwort", "Mot de passe", "Contraseña", "Senha"],
    "guideStay": ["로그인 상태 유지", "Stay signed in", "ログイン状態を保持", "保持登录状态", "保持登入狀態", "Angemeldet bleiben", "Rester connecté", "Mantener la sesión iniciada", "Manter conectado"],
    "guideOpen": ["Riot 로그인 열기", "Open Riot sign-in", "Riot のログイン画面を開く", "打开 Riot 登录页面", "開啟 Riot 登入頁面", "Riot-Anmeldung öffnen", "Ouvrir la connexion Riot", "Abrir el inicio de sesión de Riot", "Abrir o login da Riot"],
    "guideAuto": [
        "로그인하면 SwapPass가 계정을 자동으로 저장해요.", "When you sign in, SwapPass saves the account automatically.", "ログインすると SwapPass がアカウントを自動で保存します。",
        "登录后，SwapPass 会自动保存账号。", "登入後，SwapPass 會自動儲存帳號。", "Nach der Anmeldung speichert SwapPass das Konto automatisch.",
        "Une fois connecté, SwapPass enregistre le compte automatiquement.", "Al iniciar sesión, SwapPass guarda la cuenta automáticamente.", "Ao entrar, o SwapPass salva a conta automaticamente.",
    ],
    "guideSkip": ["다음부터 이 안내 건너뛰기", "Skip this guide next time", "次回からこの案内をスキップ", "下次跳过此说明", "下次略過此說明", "Diesen Hinweis künftig überspringen", "Ne plus afficher ce guide", "No mostrar esta guía la próxima vez", "Pular este guia da próxima vez"],
    "savedKeeps": ["이 로그인은 약 $1일 동안 유지돼요.", "This sign-in lasts about $1 days.", "このログインは約$1日間保持されます。", "此登录可保持约 $1 天。", "此登入可保持約 $1 天。", "Diese Anmeldung hält etwa $1 Tage.", "Cette session dure environ $1 jours.", "Esta sesión dura unos $1 días.", "Esta sessão dura cerca de $1 dias."],
    "savedTempTitle": ["임시 로그인으로 저장했어요", "Saved as a temporary sign-in", "一時ログインとして保存しました", "已保存为临时登录", "已儲存為臨時登入", "Als temporäre Anmeldung gespeichert", "Enregistré comme session temporaire", "Guardada como sesión temporal", "Salva como sessão temporária"],
    "savedTempLead": [
        "로그인 상태 유지를 체크하지 않은 로그인이라 금방 풀릴 수 있어요. 체크하고 다시 로그인하면 오래 유지돼요.",
        "“Stay signed in” was not ticked, so this sign-in may stop working soon. Sign in again with the box ticked to keep it for a long time.",
        "「ログイン状態を保持」にチェックしていないログインのため、すぐに切れることがあります。チェックしてログインし直すと長く使えます。",
        "此次登录未勾选“保持登录状态”，可能很快失效。勾选后重新登录即可长期保持。",
        "此次登入未勾選「保持登入狀態」，可能很快失效。勾選後重新登入即可長期保持。",
        "„Angemeldet bleiben“ war nicht angekreuzt, daher kann diese Anmeldung bald ablaufen. Melde dich mit Häkchen erneut an, damit sie lange hält.",
        "« Rester connecté » n’était pas coché : cette session peut cesser de fonctionner rapidement. Reconnectez-vous en cochant la case pour la garder longtemps.",
        "No se marcó «Mantener la sesión iniciada», así que esta sesión puede dejar de funcionar pronto. Vuelve a iniciar sesión con la casilla marcada para conservarla mucho tiempo.",
        "“Manter conectado” não foi marcado, então esta sessão pode parar de funcionar logo. Entre de novo com a caixa marcada para mantê-la por muito tempo.",
    ],
    "savedRelogin": ["다시 로그인하기", "Sign in again", "ログインし直す", "重新登录", "重新登入", "Erneut anmelden", "Se reconnecter", "Volver a iniciar sesión", "Entrar de novo"],
    "hintStay": [
        "이 항목을 체크하면 저장한 계정이 오래 유지돼요.", "Tick this box and your saved account keeps working for a long time.", "この項目にチェックすると、保存したアカウントが長く使えます。",
        "勾选此项，保存的账号可以长期使用。", "勾選此項，儲存的帳號可以長期使用。", "Kreuze dieses Feld an, dann funktioniert dein gespeichertes Konto lange.",
        "Cochez cette case : votre compte enregistré restera utilisable longtemps.", "Marca esta casilla y tu cuenta guardada seguirá funcionando mucho tiempo.", "Marque esta caixa e sua conta salva continuará funcionando por muito tempo.",
    ],
    "hintDone": [
        "좋아요! 이제 로그인하면 계정이 오래 유지돼요.", "Good. Sign in now and the account will last.", "OK です。このままログインすると長く使えます。", "好了！现在登录，账号即可长期保持。", "好了！現在登入，帳號即可長期保持。",
        "Gut. Melde dich jetzt an, dann hält das Konto lange.", "Parfait. Connectez-vous, le compte restera actif longtemps.", "Listo. Inicia sesión ahora y la cuenta durará.", "Pronto. Entre agora e a conta vai durar.",
    ],
    "hintClose": ["이 안내 다시 보지 않기", "Do not show this again", "今後表示しない", "不再显示", "不再顯示", "Nicht mehr anzeigen", "Ne plus afficher", "No volver a mostrar", "Não mostrar novamente"],
}


def main():
    check = "--check" in sys.argv[1:]
    root = pathlib.Path(__file__).resolve().parent.parent / "extension" / "_locales"
    for key, texts in M.items():
        if len(texts) != len(LOCALES):
            raise SystemExit(f"{key}: {len(texts)} entries, expected {len(LOCALES)}")
    stale = []
    for i, loc in enumerate(LOCALES):
        out = {key: {"message": texts[i]} for key, texts in M.items()}
        if len(out["extDesc"]["message"]) > 132:
            raise SystemExit(f"{loc}: extDesc is {len(out['extDesc']['message'])} characters (limit 132)")
        text = json.dumps(out, ensure_ascii=False, indent=2) + "\n"
        path = root / loc / "messages.json"
        if check:
            if not path.is_file() or path.read_text(encoding="utf-8") != text:
                stale.append(str(path.relative_to(root.parent.parent)))
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
    if stale:
        raise SystemExit("out of date, run python3 scripts/build-locales.py:\n  " + "\n  ".join(stale))
    print(f"{len(LOCALES)} locales x {len(M)} messages" + (" (up to date)" if check else ""))


if __name__ == "__main__":
    main()
