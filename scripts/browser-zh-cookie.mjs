// These gates drive the Chinese interface, so every browser context gets the Chinese
// language cookie (visitors without one see English).
export const zhCookie = (base) => `
  const zh = [{ name: "lang", value: "zh", url: ${JSON.stringify(base)} }];
  const browser = page.context().browser();
  if (!browser.__zhCookie) {
    const newContext = browser.newContext.bind(browser);
    browser.newContext = async (...args) => {
      const context = await newContext(...args);
      await context.addCookies(zh);
      return context;
    };
    browser.__zhCookie = true;
  }
  await page.context().addCookies(zh);
  if (page.url().startsWith("http")) await page.reload();`;
