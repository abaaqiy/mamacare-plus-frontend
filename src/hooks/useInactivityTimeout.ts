import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { disconnectSocket } from '../api/socket';

/**
 * Signs the user out after a period of inactivity.
 *
 * Listens for user activity events (mouse, keyboard, touch, scroll).
 * If no activity is detected within `timeoutMs`, clears the session and
 * navigates back to the login page.
 */
export function useInactivityTimeout(timeoutMs: number = 5 * 60 * 1000) {
  const navigate = useNavigate();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const clearSession = () => {
      // Clean up session
      disconnectSocket();
      localStorage.removeItem('mamacare_token');
      localStorage.removeItem('mamacare_user');

      toast.error('You were signed out due to inactivity.');

      // Redirect to login page
      navigate('/', { replace: true });
    };

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(clearSession, timeoutMs);
    };

    // Events that count as "activity"
    const activityEvents: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
      'click',
    ];

    // Start the timer on mount
    resetTimer();

    // Reset the timer whenever the user does anything
    activityEvents.forEach((event) =>
      window.addEventListener(event, resetTimer, { passive: true })
    );

    // Also reset on tab visibility change (returning to tab counts as activity)
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') resetTimer();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // Cleanup on unmount
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      activityEvents.forEach((event) =>
        window.removeEventListener(event, resetTimer)
      );
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [timeoutMs, navigate]);
}