document.getElementById('cleanBtn').addEventListener('click', async () => {
  const statusDiv = document.getElementById('status');
  statusDiv.textContent = "検索中...";

  // 1. アクティブなタブを取得
  let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab || !tab.url) {
    statusDiv.textContent = "URLが取得できませんでした。";
    return;
  }

  // http/https 以外のページ（設定画面など）では動かないようにする
  if (!tab.url.startsWith('http')) {
    statusDiv.textContent = "このページでは実行できません。";
    return;
  }

  try {
    // 2. 「このURLで有効なCookie」をすべて取得
    // ※ domain指定ではなく url指定にすることで、サブドメイン等の漏れを防ぐ
    const cookies = await chrome.cookies.getAll({ 
      url: tab.url,
      storeId: tab.cookieStoreId // 現在のタブと同じモード(通常/シークレット)を対象にする
    });

    if (cookies.length === 0) {
      statusDiv.textContent = "Cookieが見つかりませんでした (0個)";
      console.log("No cookies found for URL:", tab.url);
      return;
    }

    // 3. 削除実行
    let count = 0;
    for (const cookie of cookies) {
      // CookieのURLを生成して削除リクエストを送る
      const protocol = cookie.secure ? "https:" : "http:";
      //cookie.domainの先頭のドットを削除する。
      const domain = cookie.domain.startsWith('.') ? cookie.domain.substring(1) : cookie.domain;
      const cookieUrl = `${protocol}//${domain}${cookie.path}`;

      await chrome.cookies.remove({
        url: cookieUrl,
        name: cookie.name,
        storeId: cookie.storeId
      });
      count++;
    }

    statusDiv.textContent = `完了: ${count}個のCookieを削除しました`;
    //リロード
    chrome.tabs.reload(tab.id);

  } catch (error) {
    statusDiv.textContent = "エラーが発生しました。";
    console.error("Cookie Error:", error);
  }
});