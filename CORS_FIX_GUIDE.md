# CORS Fix Guide for LM Studio / Ollama Integration

## Problem

When connecting to your local LM Studio server at `http://192.168.1.68:1234` from the React app running on `http://localhost:3000`, you get a CORS (Cross-Origin Resource Sharing) error:

```
Access to fetch at 'http://192.168.1.68:1234/api/tags' from origin 'http://localhost:3000' 
has been blocked by CORS policy: Response to preflight request doesn't pass access control check: 
No 'Access-Control-Allow-Origin' header is present on the requested resource.
```

## Solutions Implemented

We've implemented **TWO** solutions that work together:

### Solution 1: Vite Dev Server Proxy (Browser Mode)

When running in development mode (`npm run dev`), Vite's dev server now proxies requests to your LM Studio server, bypassing CORS restrictions.

**Configuration in `vite.config.ts`:**
```typescript
server: {
  proxy: {
    '/api/lm-studio': {
      target: 'http://192.168.1.68:1234',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api\/lm-studio/, ''),
    },
  },
}
```

**How it works:**
- Requests to `http://localhost:3000/api/lm-studio/api/tags` get proxied to `http://192.168.1.68:1234/api/tags`
- The proxy runs server-side, so CORS doesn't apply
- Automatically enabled in dev mode, no configuration needed

### Solution 2: Electron IPC Proxy (Electron Mode)

When running in Electron (`npm run electron-dev`), requests are proxied through Electron's main process, which isn't subject to CORS restrictions.

**Configuration in `electron/main.js`:**
```javascript
ipcMain.handle('fetch-proxy', async (event, url, options) => {
  const fetch = (await import('node-fetch')).default;
  const response = await fetch(url, options);
  const data = await response.json();
  return {
    ok: response.ok,
    status: response.status,
    data: data
  };
});
```

**How it works:**
- Renderer process calls `window.electronAPI.fetchProxy()`
- Main process makes the actual HTTP request (no CORS)
- Response is sent back to renderer process

## How to Use

### Development Mode (Browser)
```bash
npm run dev
```
- The app will automatically use the Vite proxy
- No additional configuration needed
- Check console for: `🔄 Using Vite dev proxy`

### Electron Mode
```bash
npm run electron-dev
```
- The app will automatically use Electron IPC proxy
- No additional configuration needed
- Check console for: `🔄 Using Electron proxy to bypass CORS`

## Testing the Connection

1. **Make sure LM Studio is running** at `http://192.168.1.68:1234`
2. Start the app with either `npm run dev` or `npm run electron-dev`
3. Look for the "Status Panel" card in the UI
4. Click "Test Local LLM" button
5. You should see: ✅ Connection successful

## Troubleshooting

### Still getting CORS errors?

**Check 1: Is LM Studio running?**
```bash
curl http://192.168.1.68:1234/api/tags
```
If this fails, LM Studio isn't running or isn't accessible.

**Check 2: Is the endpoint correct?**
In the app's settings, verify the endpoint is: `http://192.168.1.68:1234`

**Check 3: Restart the dev server**
```bash
# Stop the current process (Ctrl+C)
npm run dev  # or npm run electron-dev
```

**Check 4: Clear browser cache**
Sometimes the browser caches failed requests. Do a hard refresh:
- Chrome/Edge: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
- Firefox: `Ctrl+F5` (Windows) or `Cmd+Shift+R` (Mac)

### LM Studio CORS Configuration (Alternative)

If you want to enable CORS in LM Studio itself:

1. Open LM Studio settings
2. Look for "Server Settings" or "API Settings"
3. Find "CORS" or "Allow Origins"
4. Add: `http://localhost:3000`
5. Restart LM Studio

**Note:** This is NOT necessary with our proxy solutions, but can be useful if you want to connect from other applications.

## Production Mode

For production builds:

### Electron (Recommended)
```bash
npm run electron-build
```
The Electron IPC proxy will work automatically in the packaged app.

### Web Build
If deploying as a web app, you'll need to configure CORS on your LM Studio server, or use a backend server as a proxy.

## Code Changes Made

### Files Modified:
1. `services/localLLMService.ts` - Added proxy detection and URL rewriting
2. `electron/main.js` - Added IPC handler for fetch proxy
3. `electron/preload.js` - Exposed fetch proxy to renderer
4. `vite.config.ts` - Added dev server proxy configuration
5. `package.json` - Added `node-fetch` dependency

### Key Functions:
- `safeFetch()` - Detects environment and uses appropriate proxy
- `getProxyUrl()` - Rewrites URLs for Vite dev proxy
- `fetchProxy` IPC handler - Makes requests from Electron main process

## Additional Notes

- The proxy solutions only affect requests to `http://192.168.1.68:1234`
- Other API calls (like Google Gemini) are unaffected
- Both solutions work automatically based on the environment
- No user configuration required
- Works with both Ollama and LM Studio

## Need Help?

If you're still having issues:

1. Check the browser console for error messages
2. Check the terminal where you ran `npm run dev` for proxy logs
3. Verify LM Studio is accessible: `curl http://192.168.1.68:1234/api/tags`
4. Try restarting both the app and LM Studio
