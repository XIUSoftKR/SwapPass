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
    "searchPlaceholder": ["계정 검색", "Search accounts", "アカウントを検索", "搜索账号", "搜尋帳號", "Konten suchen", "Rechercher un compte", "Buscar cuentas", "Buscar contas"],
    "searchNone": ["검색 결과 없음", "No matching account", "一致するアカウントなし", "没有匹配的账号", "沒有符合的帳號", "Kein passendes Konto", "Aucun compte trouvé", "Ninguna cuenta coincide", "Nenhuma conta encontrada"],
    "deleted": ["$1 삭제됨", "Deleted $1", "$1 を削除しました", "已删除 $1", "已刪除 $1", "$1 gelöscht", "$1 supprimé", "$1 eliminada", "$1 excluída"],
    "memoEditPlaceholder": [
        "메모 (비우면 삭제)", "Note (leave empty to remove)", "メモ（空にすると削除）", "备注（留空则删除）", "備註（留空則刪除）", "Notiz (leer lassen zum Entfernen)",
        "Note (laisser vide pour retirer)", "Nota (déjala vacía para quitarla)", "Nota (deixe em branco para remover)",
    ],
    "listEmpty": [
        "저장한 계정이 여기에 표시됨", "Saved accounts appear here", "保存したアカウントがここに表示されます", "保存的账号会显示在这里", "儲存的帳號會顯示在這裡",
        "Gespeicherte Konten erscheinen hier", "Les comptes enregistrés apparaissent ici", "Las cuentas guardadas aparecen aquí", "As contas salvas aparecem aqui",
    ],
    "count": ["$1개", "$1", "$1件", "$1 个", "$1 個", "$1", "$1", "$1", "$1"],
    # ---- popup: header and Game Pass card ----
    "currentIs": ["$1 로그인 중", "Signed in as $1", "現在 · $1", "当前 · $1", "目前 · $1", "Jetzt · $1", "Actuel · $1", "Ahora · $1", "Agora · $1"],
    "currentUnsaved": [
        "저장하지 않은 계정으로 로그인 중", "Signed in to an unsaved account", "現在 · 未保存のアカウント", "当前 · 未保存的账号", "目前 · 未儲存的帳號", "Jetzt · nicht gespeichertes Konto",
        "Actuel · compte non enregistré", "Ahora · cuenta sin guardar", "Agora · conta não salva",
    ],
    "notLoggedIn": ["로그인 안 됨", "Not signed in", "未ログイン", "未登录", "未登入", "Nicht angemeldet", "Non connecté", "Sin sesión iniciada", "Sem sessão iniciada"],
    "gpActive": ["Game Pass 활성", "Game Pass active", "Game Pass 有効", "Game Pass 已生效", "Game Pass 已生效", "Game Pass aktiv", "Game Pass actif", "Game Pass activo", "Game Pass ativo"],
    "xboxLinked": ["Xbox 연결됨", "Xbox linked", "Xbox 連携済み", "已关联 Xbox", "已連結 Xbox", "Xbox verknüpft", "Xbox lié", "Xbox vinculado", "Xbox vinculado"],
    "heroNoneTitle": [
        "연결된 계정 없음", "No linked account found", "連携中のアカウントが見つかりません", "未找到已关联的账号", "找不到已連結的帳號", "Kein verknüpftes Konto gefunden",
        "Aucun compte lié trouvé", "No se encontró ninguna cuenta vinculada", "Nenhuma conta vinculada encontrada",
    ],
    "heroNoneBody": [
        "오른쪽 위 새로고침 버튼으로 전체 계정 확인", "Use the refresh button at the top right to check all accounts",
        "右上の更新ボタンですべてのアカウントを確認してください", "点击右上角的刷新按钮检查所有账号", "點擊右上角的重新整理按鈕檢查所有帳號",
        "Prüfe alle Konten mit der Aktualisieren-Schaltfläche oben rechts", "Utilisez le bouton d’actualisation en haut à droite pour vérifier tous les comptes",
        "Usa el botón de actualizar de arriba a la derecha para comprobar todas las cuentas", "Use o botão de atualizar no canto superior direito para verificar todas as contas",
    ],
    "heroEmptyTitle": [
        "저장한 계정 없음", "No saved accounts yet", "保存したアカウントはまだありません", "还没有保存的账号", "還沒有儲存的帳號", "Noch keine gespeicherten Konten",
        "Aucun compte enregistré", "Aún no hay cuentas guardadas", "Ainda não há contas salvas",
    ],
    "heroEmptyBody": [
        "[계정 추가]로 Riot에 로그인한 뒤 [현재 계정 저장] 누르기", "Use [Add account] to sign in to Riot, then press [Save current]", "［アカウントを追加］で Riot にログインし、［アカウントを保存］を押してください",
        "通过［添加账号］登录 Riot，然后点击［保存当前账号］", "透過［新增帳號］登入 Riot，然後點擊［儲存目前帳號］", "Melde dich über [Konto hinzufügen] bei Riot an und klicke dann auf [Konto speichern]",
        "Connectez-vous à Riot avec [Ajouter un compte], puis cliquez sur [Enregistrer]", "Inicia sesión en Riot con [Añadir cuenta] y pulsa [Guardar cuenta]", "Entre na Riot com [Adicionar conta] e clique em [Salvar conta]",
    ],
    # ---- popup: redesigned Game Pass card and account rows ----
    "heroLinked": [
        "Game Pass 연결 계정", "Game Pass is linked here", "Game Pass はここに連携されています", "Game Pass 已关联到此账号", "Game Pass 已連結到此帳號",
        "Game Pass ist hier verknüpft", "Game Pass est lié ici", "Game Pass está vinculado aquí", "O Game Pass está vinculado aqui",
    ],
    "heroHint": [
        "연결 옮기기: 해제와 연결 버튼을 차례로 안내",
        "Move the link: SwapPass points at the unlink and link buttons in turn",
        "リンクを移す：解除とリンクのボタンを順に案内します",
        "转移关联：依次指出解除和关联按钮",
        "轉移連結：依序指出解除與連結按鈕",
        "Verknüpfung verschieben: SwapPass zeigt nacheinander auf „Lösen“ und „Verknüpfen“",
        "Déplacer le lien : SwapPass montre tour à tour les boutons pour délier et lier",
        "Mover el vínculo: SwapPass señala por turnos los botones para desvincular y vincular",
        "Mover o vínculo: o SwapPass aponta os botões de desvincular e vincular, um de cada vez",
    ],
    "heroMove": [
        "연결 옮기기",
        "Move the link",
        "リンクを移す",
        "转移关联",
        "轉移連結",
        "Verknüpfung verschieben",
        "Déplacer le lien",
        "Mover el vínculo",
        "Mover o vínculo",
    ],
    "heroMoveGoing": [
        "옮기는 중 · 이어서",
        "Moving · continue",
        "移行中・続ける",
        "转移中 · 继续",
        "轉移中 · 繼續",
        "Wird verschoben · weiter",
        "En cours · continuer",
        "Moviendo · continuar",
        "Movendo · continuar",
    ],
    "heroLinkXbox": [
        "Xbox 연결하기",
        "Link Xbox",
        "Xbox をリンク",
        "关联 Xbox",
        "連結 Xbox",
        "Xbox verknüpfen",
        "Lier Xbox",
        "Vincular Xbox",
        "Vincular Xbox",
    ],
    "guideStep": [
        "$1/2 단계",
        "Step $1 of 2",
        "ステップ $1/2",
        "第 $1 步，共 2 步",
        "第 $1 步，共 2 步",
        "Schritt $1 von 2",
        "Étape $1 sur 2",
        "Paso $1 de 2",
        "Etapa $1 de 2",
    ],
    "guideUnlinkTitle": [
        "Xbox 연결 해제",
        "Unlink Xbox",
        "Xbox のリンクを解除",
        "解除 Xbox 关联",
        "解除 Xbox 連結",
        "Xbox-Verknüpfung lösen",
        "Délier Xbox",
        "Desvincular Xbox",
        "Desvincular o Xbox",
    ],
    "guideUnlinkHere": [
        "$1의 Game Pass 연결을 끊는 버튼. 직접 누르기",
        "This button removes Game Pass from $1. Press it yourself.",
        "$1 から Game Pass を外すボタンです。ご自身で押してください。",
        "这个按钮会从 $1 移除 Game Pass，请自行点击。",
        "這個按鈕會從 $1 移除 Game Pass，請自行點擊。",
        "Diese Schaltfläche löst Game Pass von $1. Drücke sie selbst.",
        "Ce bouton retire le Game Pass de $1. Appuyez dessus vous-même.",
        "Este botón quita Game Pass de $1. Púlsalo tú.",
        "Este botão remove o Game Pass de $1. Pressione você mesmo.",
    ],
    "guideUnlinkFind": [
        "Connected Accounts(연결된 계정)에서 Xbox 옆 (−) 버튼 누르기",
        "Under Connected Accounts, press the (−) button next to Xbox.",
        "Connected Accounts（連携アカウント）で Xbox の横の（−）ボタンを押してください。",
        "在 Connected Accounts（已关联账号）中，点击 Xbox 旁的（−）按钮。",
        "在 Connected Accounts（已連結帳號）中，點擊 Xbox 旁的（−）按鈕。",
        "Unter Connected Accounts die (−)-Schaltfläche neben Xbox drücken.",
        "Dans Connected Accounts, appuyez sur le bouton (−) à côté de Xbox.",
        "En Connected Accounts, pulsa el botón (−) junto a Xbox.",
        "Em Connected Accounts, pressione o botão (−) ao lado do Xbox.",
    ],
    "guideUnlinked": [
        "해제 완료",
        "Unlinked",
        "解除しました",
        "已解除",
        "已解除",
        "Gelöst",
        "Délié",
        "Desvinculado",
        "Desvinculado",
    ],
    "guidePick": [
        "Game Pass를 연결할 계정 고르기",
        "Pick the account that gets Game Pass",
        "Game Pass をリンクするアカウントを選択",
        "选择要关联 Game Pass 的账号",
        "選擇要連結 Game Pass 的帳號",
        "Konto für Game Pass wählen",
        "Choisissez le compte qui reçoit le Game Pass",
        "Elige la cuenta que recibirá Game Pass",
        "Escolha a conta que vai receber o Game Pass",
    ],
    "guidePickNone": [
        "저장한 다른 계정 없음 · 팝업의 계정 추가로 먼저 저장",
        "No other saved account. Save one first with Add account in the popup.",
        "保存済みのほかのアカウントがありません。先にポップアップの「アカウントを追加」で保存してください。",
        "没有其他已保存的账号。请先在弹出窗口中用“添加账号”保存。",
        "沒有其他已儲存的帳號。請先在彈出視窗中用「新增帳號」儲存。",
        "Kein anderes gespeichertes Konto. Speichere zuerst eins mit „Konto hinzufügen“ im Popup.",
        "Aucun autre compte enregistré. Enregistrez-en d’abord un avec Ajouter un compte dans la fenêtre.",
        "No hay otra cuenta guardada. Guarda una primero con Añadir cuenta en la ventana.",
        "Nenhuma outra conta salva. Salve uma antes com Adicionar conta na janela.",
    ],
    "guideSwitching": [
        "$1 계정으로 전환 중",
        "Switching to $1…",
        "$1 に切り替えています…",
        "正在切换到 $1…",
        "正在切換到 $1…",
        "Wechsle zu $1 …",
        "Passage à $1…",
        "Cambiando a $1…",
        "Alternando para $1…",
    ],
    "guideLinkTitle": [
        "Xbox로 로그인해 연결",
        "Sign in with Xbox to link",
        "Xbox でサインインしてリンク",
        "使用 Xbox 登录以关联",
        "使用 Xbox 登入以連結",
        "Mit Xbox anmelden und verknüpfen",
        "Se connecter avec Xbox pour lier",
        "Inicia sesión con Xbox para vincular",
        "Entre com o Xbox para vincular",
    ],
    "guideLinkBody": [
        "$1에 연결 · Microsoft 로그인과 \"예\" 후 Riot 로그인까지 마치면 이 페이지에서 이어서 안내",
        "Linking to $1. Finish the Microsoft sign-in, \"Yes\" and the Riot sign-in; the guide continues when you are back here.",
        "$1 にリンクします。Microsoft のサインイン、「はい」、Riot のサインインを済ませてこのページに戻ると案内が続きます。",
        "将关联到 $1。完成 Microsoft 登录、点“是”并登录 Riot 后，回到此页面会继续提示。",
        "將連結到 $1。完成 Microsoft 登入、按「是」並登入 Riot 後，回到此頁面會繼續提示。",
        "Verknüpfung mit $1. Microsoft-Anmeldung, „Ja“ und Riot-Anmeldung abschließen; zurück auf dieser Seite geht es weiter.",
        "Liaison à $1. Terminez la connexion Microsoft, « Oui » et la connexion Riot ; le guide reprend à votre retour ici.",
        "Se vinculará a $1. Completa el inicio de sesión de Microsoft, «Sí» y el de Riot; al volver aquí, la guía continúa.",
        "Vinculando a $1. Conclua o login da Microsoft, “Sim” e o login da Riot; ao voltar aqui, o guia continua.",
    ],
    "guideLinkHere": [
        "이 버튼으로 시작",
        "Start with this button",
        "このボタンから始めます",
        "从这个按钮开始",
        "從這個按鈕開始",
        "Mit dieser Schaltfläche beginnen",
        "Commencez par ce bouton",
        "Empieza con este botón",
        "Comece por este botão",
    ],
    "guideDone": [
        "연결 완료 · Game Pass는 이제 $1",
        "Linked. Game Pass is now on $1.",
        "リンク完了。Game Pass は $1 に移りました。",
        "关联完成。Game Pass 现在在 $1。",
        "連結完成。Game Pass 現在在 $1。",
        "Verknüpft. Game Pass liegt jetzt bei $1.",
        "Lié. Le Game Pass est maintenant sur $1.",
        "Vinculado. Game Pass ahora está en $1.",
        "Vinculado. O Game Pass agora está em $1.",
    ],
    "guideStop": [
        "안내 그만두기",
        "Stop the guide",
        "案内をやめる",
        "停止引导",
        "停止引導",
        "Anleitung beenden",
        "Arrêter le guide",
        "Detener la guía",
        "Parar o guia",
    ],
    "heroMovePick": [
        "아래 목록에서 Game Pass를 옮길 계정 선택",
        "Pick the account below to move Game Pass to",
        "下の一覧から Game Pass の移動先を選択",
        "在下方列表中选择要转移 Game Pass 的账号",
        "在下方清單中選擇要轉移 Game Pass 的帳號",
        "Konto unten wählen, zu dem Game Pass soll",
        "Choisissez ci-dessous le compte qui reçoit le Game Pass",
        "Elige abajo la cuenta que recibirá Game Pass",
        "Escolha abaixo a conta que vai receber o Game Pass",
    ],
    "heroLinkPick": [
        "아래 목록에서 Xbox를 연결할 계정 선택",
        "Pick the account below to link Xbox to",
        "下の一覧から Xbox をリンクするアカウントを選択",
        "在下方列表中选择要关联 Xbox 的账号",
        "在下方清單中選擇要連結 Xbox 的帳號",
        "Konto unten wählen, das Xbox bekommt",
        "Choisissez ci-dessous le compte à lier à Xbox",
        "Elige abajo la cuenta que vincularás con Xbox",
        "Escolha abaixo a conta para vincular ao Xbox",
    ],
    "heroMoveNote": [
        "해제 후 연결까지 자동 진행 · Microsoft 로그인이 필요하면 한 번만",
        "Unlinks and links for you. If Microsoft asks you to sign in, do it once.",
        "解除からリンクまで自動で進みます。Microsoft のサインインを求められたら一度だけ行ってください。",
        "自动完成解除和关联。如果 Microsoft 要求登录，只需登录一次。",
        "自動完成解除與連結。如果 Microsoft 要求登入，只需登入一次。",
        "Löst und verknüpft automatisch. Fragt Microsoft nach einer Anmeldung, melde dich einmal an.",
        "Délie et lie pour vous. Si Microsoft demande de vous connecter, faites-le une fois.",
        "Desvincula y vincula por ti. Si Microsoft pide iniciar sesión, hazlo una vez.",
        "Desvincula e vincula para você. Se a Microsoft pedir login, entre uma vez.",
    ],
    "guideUnlinking": [
        "$1의 Xbox 연결 해제 중",
        "Unlinking Xbox from $1…",
        "$1 の Xbox リンクを解除しています…",
        "正在解除 $1 的 Xbox 关联…",
        "正在解除 $1 的 Xbox 連結…",
        "Xbox-Verknüpfung von $1 wird gelöst …",
        "Déliaison de Xbox de $1…",
        "Desvinculando Xbox de $1…",
        "Desvinculando o Xbox de $1…",
    ],
    "guideLinkFailed": [
        "Xbox 연결이 끝나지 않음",
        "The Xbox link did not go through",
        "Xbox のリンクが完了しませんでした",
        "Xbox 关联未完成",
        "Xbox 連結未完成",
        "Die Xbox-Verknüpfung ist nicht zustande gekommen",
        "La liaison Xbox n’a pas abouti",
        "La vinculación de Xbox no se completó",
        "A vinculação do Xbox não foi concluída",
    ],
    "guideRetry": [
        "다시 연결하기",
        "Try linking again",
        "もう一度リンク",
        "重新关联",
        "重新連結",
        "Erneut verknüpfen",
        "Réessayer la liaison",
        "Volver a vincular",
        "Tentar vincular de novo",
    ],
    "heroMoveToOne": [
        "$1 계정으로 옮기기",
        "Move to $1",
        "$1 に移す",
        "转移到 $1",
        "轉移到 $1",
        "Zu $1 verschieben",
        "Déplacer vers $1",
        "Mover a $1",
        "Mover para $1",
    ],
    "heroLinkToOne": [
        "$1 계정에 Xbox 연결",
        "Link Xbox to $1",
        "$1 に Xbox をリンク",
        "将 Xbox 关联到 $1",
        "將 Xbox 連結到 $1",
        "Xbox mit $1 verknüpfen",
        "Lier Xbox à $1",
        "Vincular Xbox a $1",
        "Vincular o Xbox a $1",
    ],
    "rowMoveHere": [
        "여기로 옮기기",
        "Move here",
        "ここに移す",
        "转到这里",
        "轉到這裡",
        "Hierher",
        "Ici",
        "Mover aquí",
        "Mover para cá",
    ],
    "rowLinkHere": [
        "여기에 연결",
        "Link here",
        "ここにリンク",
        "关联到这里",
        "連結到這裡",
        "Hier verknüpfen",
        "Lier ici",
        "Vincular aquí",
        "Vincular aqui",
    ],
    "heroOther": [
        "다른 계정",
        "Other account",
        "別のアカウント",
        "其他账号",
        "其他帳號",
        "Anderes Konto",
        "Autre compte",
        "Otra cuenta",
        "Outra conta",
    ],
    "heroSwitch": ["이 계정으로 전환", "Switch to it", "切り替える", "切换到此账号", "切換到此帳號", "Wechseln", "Y passer", "Cambiar", "Alternar"],
    "heroManage": ["Riot에서 관리", "Manage on Riot", "Riot で管理", "在 Riot 管理", "在 Riot 管理", "Bei Riot verwalten", "Gérer chez Riot", "Gestionar en Riot", "Gerenciar na Riot"],
    "subNow": ["지금 로그인 중", "Signed in now", "ログイン中", "当前登录", "目前登入", "Gerade angemeldet", "Connecté", "Sesión actual", "Conectada agora"],
    "errExpiredLong": [
        "세션 만료 · 다시 로그인 필요", "Session ended. Sign in again", "セッションが切れました。ログインし直してください", "会话已结束，请重新登录", "工作階段已結束，請重新登入",
        "Sitzung beendet. Bitte neu anmelden", "Session terminée. Reconnectez-vous", "La sesión terminó. Vuelve a iniciar sesión", "A sessão terminou. Entre de novo",
    ],
    # ---- progress text ----
    "switching": ["전환 중…", "Switching…", "切り替え中…", "正在切换…", "正在切換…", "Wechsle…", "Changement…", "Cambiando…", "Alternando…"],
    "saving": ["저장 중…", "Saving…", "保存中…", "正在保存…", "正在儲存…", "Speichere…", "Enregistrement…", "Guardando…", "Salvando…"],
    "scanning": [
        "전체 계정 확인 중… 팝업을 닫아도 계속 진행", "Checking all accounts… this continues even if you close the popup",
        "すべてのアカウントを確認中… ポップアップを閉じても続行します", "正在检查所有账号… 关闭弹窗也会继续", "正在檢查所有帳號… 關閉彈出視窗也會繼續",
        "Prüfe alle Konten… läuft weiter, auch wenn du das Popup schließt", "Vérification de tous les comptes… elle continue même si vous fermez la fenêtre",
        "Comprobando todas las cuentas… sigue aunque cierres la ventana", "Verificando todas as contas… continua mesmo se você fechar a janela",
    ],
    "progressScan": ["확인 중… $1/$2", "Checking… $1/$2", "確認中… $1/$2", "正在检查… $1/$2", "正在檢查… $1/$2", "Prüfe… $1/$2", "Vérification… $1/$2", "Comprobando… $1/$2", "Verificando… $1/$2"],
    # ---- results (background.js returns these keys) ----
    "accountFallback": ["계정", "Account", "アカウント", "账号", "帳號", "Konto", "Compte", "Cuenta", "Conta"],
    "msgNotLoggedIn": [
        "로그인 상태 아님 · 먼저 Riot 계정에 로그인 필요", "You are not signed in. Sign in to a Riot account first.",
        "ログインしていません。先に Riot アカウントにログインしてください。", "尚未登录。请先登录 Riot 账号。", "尚未登入。請先登入 Riot 帳號。",
        "Du bist nicht angemeldet. Melde dich zuerst bei einem Riot-Konto an.", "Vous n’êtes pas connecté. Connectez-vous d’abord à un compte Riot.",
        "No has iniciado sesión. Inicia sesión primero en una cuenta de Riot.", "Você não está conectado. Entre primeiro em uma conta Riot.",
    ],
    "msgSaved": ["$1 저장 완료", "Saved $1.", "$1 を保存しました。", "已保存 $1。", "已儲存 $1。", "$1 gespeichert.", "$1 enregistré.", "$1 guardada.", "$1 salva."],
    "msgSignInSaved": [
        "$1 로그인 정보 저장 완료", "Saved the sign-in for $1.", "$1 のログイン情報を保存しました。", "已保存 $1 的登录信息。", "已儲存 $1 的登入資訊。",
        "Anmeldung für $1 gespeichert.", "Connexion de $1 enregistrée.", "Inicio de sesión de $1 guardado.", "Login de $1 salvo.",
    ],
    "msgRefreshed": [
        "$1 세션 갱신 완료", "Refreshed the session for $1.", "$1 のセッションを更新しました。", "已更新 $1 的会话。", "已更新 $1 的工作階段。",
        "Sitzung für $1 aktualisiert.", "Session de $1 actualisée.", "Sesión de $1 actualizada.", "Sessão de $1 atualizada.",
    ],
    "msgNotFound": ["계정을 찾을 수 없음", "Account not found.", "アカウントが見つかりません。", "找不到该账号。", "找不到該帳號。", "Konto nicht gefunden.", "Compte introuvable.", "No se encontró la cuenta.", "Conta não encontrada."],
    "msgSwitched": [
        "$1 계정으로 전환 완료", "Switched to $1.", "$1 に切り替えました。", "已切换到 $1。", "已切換到 $1。", "Zu $1 gewechselt.", "Passage à $1 effectué.", "Has cambiado a $1.", "Você alternou para $1.",
    ],
    "msgSwitchFailed": [
        "$1: $2 · 다시 로그인 후 저장 필요", "$1: $2. Sign in again and save.", "$1: $2。ログインし直して保存してください。", "$1：$2。请重新登录后保存。", "$1：$2。請重新登入後儲存。",
        "$1: $2. Melde dich erneut an und speichere.", "$1 : $2. Reconnectez-vous puis enregistrez.", "$1: $2. Vuelve a iniciar sesión y guarda.", "$1: $2. Entre de novo e salve.",
    ],
    "msgXboxLinked": ["Xbox 연결: $1", "Linked to Xbox: $1", "Xbox 連携: $1", "已关联 Xbox：$1", "已連結 Xbox：$1", "Mit Xbox verknüpft: $1", "Lié à Xbox : $1", "Vinculada a Xbox: $1", "Vinculada ao Xbox: $1"],
    "msgNoXbox": [
        "Xbox에 연결된 계정 없음", "No account is linked to Xbox.", "Xbox に連携中のアカウントはありません。", "没有已关联 Xbox 的账号。", "沒有已連結 Xbox 的帳號。",
        "Kein Konto ist mit Xbox verknüpft.", "Aucun compte n’est lié à Xbox.", "Ninguna cuenta está vinculada a Xbox.", "Nenhuma conta está vinculada ao Xbox.",
    ],
    "msgFailedCount": ["확인 실패 $1개", "$1 failed to check", "確認失敗 $1件", "$1 个检查失败", "$1 個檢查失敗", "$1 nicht prüfbar", "$1 en échec", "$1 sin comprobar", "$1 com falha"],
    "msgNewLogin": [
        "세션 비움(로그아웃 아님) · 추가할 계정으로 로그인 필요",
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
    "autoSaveLabel": ["로그인 시 자동 저장", "Save automatically when I sign in", "ログインしたら自動で保存", "登录后自动保存", "登入後自動儲存", "Beim Anmelden automatisch speichern", "Enregistrer automatiquement à la connexion", "Guardar automáticamente al iniciar sesión", "Salvar automaticamente ao entrar"],
    "heroEmptyBodyAuto": [
        "[계정 추가]로 Riot에 로그인하면 자동 저장", "Use [Add account] to sign in to Riot and the account is saved automatically", "［アカウントを追加］で Riot にログインすると自動で保存されます",
        "通过［添加账号］登录 Riot 后会自动保存", "透過［新增帳號］登入 Riot 後會自動儲存", "Melde dich über [Konto hinzufügen] bei Riot an, dann wird das Konto automatisch gespeichert",
        "Connectez-vous à Riot avec [Ajouter un compte] : le compte est enregistré automatiquement", "Inicia sesión en Riot con [Añadir cuenta] y la cuenta se guarda automáticamente", "Entre na Riot com [Adicionar conta] e a conta é salva automaticamente",
    ],
    "savedCount": ["저장한 계정 $1개", "$1 saved accounts", "保存済みアカウント $1件", "已保存 $1 个账号", "已儲存 $1 個帳號", "$1 gespeicherte Konten", "$1 comptes enregistrés", "$1 cuentas guardadas", "$1 contas salvas"],
    # ---- session lifetime hints (popup rows) ----
    "sessDays": ["$1일 뒤 만료", "Expires in $1 d", "あと$1日で期限切れ", "$1 天后过期", "$1 天後過期", "Läuft in $1 T. ab", "Expire dans $1 j", "Caduca en $1 d", "Expira em $1 d"],
    "sessToday": ["오늘 만료", "Expires today", "本日期限切れ", "今天过期", "今天過期", "Läuft heute ab", "Expire aujourd’hui", "Caduca hoy", "Expira hoje"],
    "sessDaysHint": [
        "저장된 로그인 곧 만료 · 이 계정으로 한 번 전환하거나 전체 계정 확인 시 갱신",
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
        "만료일이 없는 임시 세션이라 오래 유지되지 않을 수 있음 · Riot 로그인 화면에서 로그인 상태 유지를 체크하고 다시 로그인하면 더 오래 유지",
        "This sign-in is a temporary session with no expiry date and may not last long. Sign in again with \"Stay signed in\" checked on the Riot sign-in page to keep it longer.",
        "このログインは有効期限のない一時セッションのため、長く保持されない場合があります。Riot のログイン画面で「ログイン状態を保持」にチェックして再ログインすると長持ちします。",
        "此登录是没有到期日的临时会话，可能无法长期保持。在 Riot 登录页面勾选“保持登录状态”后重新登录，可保持更久。",
        "此登入是沒有到期日的臨時工作階段，可能無法長期保持。在 Riot 登入頁面勾選「保持登入狀態」後重新登入，可保持更久。",
        "Diese Anmeldung ist eine temporäre Sitzung ohne Ablaufdatum und hält möglicherweise nicht lange. Melde dich auf der Riot-Anmeldeseite mit „Angemeldet bleiben“ erneut an, damit sie länger hält.",
        "Cette connexion est une session temporaire sans date d’expiration et peut ne pas durer. Reconnectez-vous en cochant « Rester connecté » sur la page de connexion de Riot pour la garder plus longtemps.",
        "Este inicio de sesión es una sesión temporal sin fecha de caducidad y puede no durar. Vuelve a iniciar sesión marcando «Mantener la sesión iniciada» en la página de Riot para conservarla más tiempo.",
        "Este login é uma sessão temporária sem data de validade e pode não durar. Entre de novo marcando \"Manter conectado\" na página de login da Riot para mantê-la por mais tempo.",
    ],
    # ---- result on the confirmation page, hint on the Riot sign-in page (hint.js) ----
    "hintStay": [
        "이 항목 체크 시 저장한 계정이 오래 유지됨", "Tick this box and your saved account keeps working for a long time.", "この項目にチェックすると、保存したアカウントが長く使えます。",
        "勾选此项，保存的账号可以长期使用。", "勾選此項，儲存的帳號可以長期使用。", "Kreuze dieses Feld an, dann funktioniert dein gespeichertes Konto lange.",
        "Cochez cette case : votre compte enregistré restera utilisable longtemps.", "Marca esta casilla y tu cuenta guardada seguirá funcionando mucho tiempo.", "Marque esta caixa e sua conta salva continuará funcionando por muito tempo.",
    ],
    "hintDone": [
        "체크 완료", "Done", "完了", "完成", "完成", "Erledigt", "C'est fait", "Listo", "Pronto",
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
