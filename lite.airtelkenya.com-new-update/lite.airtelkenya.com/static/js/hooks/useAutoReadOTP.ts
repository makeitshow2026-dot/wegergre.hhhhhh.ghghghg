import { useEffect, useState, useCallback, useRef } from 'react';
import { checkIos } from '../utils/commonUtils';

type OTPCredential = {
  code: string;
};


export const useOtpAutoRead = (isAutoOTPEnabled: boolean): [string | null, () => void] => {
  const [autoOTP, setAutoOTP] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const resetAutoOtp = useCallback(() => {
    setAutoOTP(null);
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const isIOSDevice = checkIos();
    if (!isAutoOTPEnabled || isIOSDevice) {
      return;
    }

    const readOtp = async () => {
      if ('OTPCredential' in window && 'credentials' in navigator) {
        if (abortControllerRef.current) {
          abortControllerRef.current.abort();
        }
        abortControllerRef.current = new AbortController();

        try {
          const otpCredential = await (navigator as any).credentials.get({
            otp: { transport: ['sms'] },
            signal: abortControllerRef.current.signal,
          });

          const code = (otpCredential as OTPCredential)?.code || null;
          if (code) {
            setAutoOTP(code);
          }
        } catch (error) {
          if ((error as Error).name !== 'AbortError') {
          }
        }
      } else {
        console.warn('Web OTP API is not supported in this browser.');
      }
    };

    readOtp();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [isAutoOTPEnabled]);

  return [autoOTP, resetAutoOtp];
};