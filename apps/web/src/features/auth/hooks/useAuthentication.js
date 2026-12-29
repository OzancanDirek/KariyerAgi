import i18n from '../../../i18n.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { authenticationApi } from '../api/authenticationApi.js';
import { sessionApi } from '../api/sessionApi.js';
import { clearSavedSession, getSavedSession, isRemembered, onSessionChangedElsewhere, saveSession } from '../storage/sessionStorage.js';
import { takeEmailConfirmationSession } from '../authRedirect.js';

let emailConfirmationSession = takeEmailConfirmationSession();

export function useAuthentication() {
  const [session, setSession] = useState(getSavedSession);
  const [ready, setReady] = useState(false);
  const refreshInFlight = useRef(null);

  const clearInvalidSession = useCallback((error) => {
    if (error.status === 400 || error.status === 401 || error.code === 'ACC-001') {
      clearSavedSession();
      setSession(null);
    }
  }, []);

  const refreshSession = useCallback((saved) => {
    if (!refreshInFlight.current) {
      refreshInFlight.current = (async () => {
        let refreshed;
        try {
          refreshed = await sessionApi.refresh(saved.refreshToken);
        } catch (error) {
          // Aynı anda başka sekme yenilediyse onun kaydettiği oturum kullanılır.
          const latest = getSavedSession();
          if (!latest || latest.refreshToken === saved.refreshToken) throw error;
          setSession(latest);
          return latest;
        }
        const user = await sessionApi.currentUser(refreshed.accessToken);
        const next = { ...refreshed, user };
        saveSession(next, isRemembered());
        setSession(next);
        return next;
      })().finally(() => {
        refreshInFlight.current = null;
      });
    }
    return refreshInFlight.current;
  }, []);

  useEffect(() => {
    let active = true;
    const saved = getSavedSession();
    const confirmed = emailConfirmationSession;
    emailConfirmationSession = null;

    async function restoreSession() {
      if (confirmed) {
        try {
          const user = await sessionApi.currentUser(confirmed.accessToken);
          if (active) {
            const next = { ...confirmed, user };
            saveSession(next, true);
            setSession(next);
          }
        } catch {
          if (active) {
            clearSavedSession();
            setSession(null);
          }
        } finally {
          if (active) {
            setReady(true);
          }
        }
        return;
      }

      if (!saved) {
        setReady(true);
        return;
      }
      try {
        const user = await sessionApi.currentUser(saved.accessToken);
        if (active) {
          setSession({ ...saved, user });
        }
      } catch (error) {
        try {
          if (error.status === 401) {
            const refreshed = await refreshSession(saved);
            if (active) {
              setSession(refreshed);
            }
          }
        } catch (refreshError) {
          if (active) {
            clearInvalidSession(refreshError);
          }
        }
      } finally {
        if (active) {
          setReady(true);
        }
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, [clearInvalidSession, refreshSession]);

  // Oturum bu cihazdaki bütün sekmelerde ortaktır. Başka sekmede çıkış yapılınca veya başka hesaba geçilince
  // bu sekme eski hesabın ekranında kalmaz.
  useEffect(() => onSessionChangedElsewhere((latest) => {
    setSession((current) => {
      if (!latest) return null;
      if (current && latest.user?.id && current.user?.id === latest.user.id) return { ...latest, user: { ...current.user, ...latest.user } };
      window.location.reload();
      return current;
    });
  }), []);

  async function login(credentials, rememberMe) {
    const result = await authenticationApi.login(credentials);
    const user = await sessionApi.currentUser(result.accessToken);
    const next = { ...result, user };
    saveSession(next, rememberMe);
    setSession(next);
  }

  async function register(details) {
    const result = await authenticationApi.register(details);
    if (result.session) {
      const user = await sessionApi.currentUser(result.session.accessToken);
      const next = { ...result.session, user };
      saveSession(next, true);
      setSession(next);
    }
    return result;
  }

  const runAuthenticated = useCallback(async (action) => {
    const saved = getSavedSession();
    if (!saved) {
      throw new Error(i18n.t('Oturum bulunamadı. Yeniden giriş yapın.'));
    }

    try {
      return await action(saved.accessToken);
    } catch (error) {
      if (error.status !== 401) {
        throw error;
      }

      const latest = getSavedSession();
      if (latest?.accessToken && latest.accessToken !== saved.accessToken) {
        return action(latest.accessToken);
      }

      let refreshed;
      try {
        refreshed = await refreshSession(saved);
      } catch (refreshError) {
        clearInvalidSession(refreshError);
        throw refreshError;
      }
      return action(refreshed.accessToken);
    }
  }, [clearInvalidSession, refreshSession]);

  async function logout() {
    try {
      if (session?.accessToken) {
        await authenticationApi.logout(session.accessToken);
      }
    } catch {
      // Sunucuya ulaşılamasa da cihazdaki oturum kapatılır.
    } finally {
      clearSavedSession();
      setSession(null);
    }
  }

  return { session, ready, login, register, logout, runAuthenticated };
}
