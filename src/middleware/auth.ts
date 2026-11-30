import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser, isStaffRole } from '../db/users.ts';

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  companyName: string;
  phone: string;
  role: string;
  status: string;
  mfaEnabled: boolean;
  notificationPrefs: { emailUpdates: boolean; projectAlerts: boolean; appointmentReminders: boolean };
}

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  dbUser?: DbUser;
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    const email = decoded.email || `${decoded.uid}@users.local`;
    const dbUser = await getOrCreateUser(decoded.uid, email, decoded.name);
    if (dbUser.status === 'suspended') {
      return res.status(403).json({ error: 'This account has been suspended.' });
    }
    req.dbUser = dbUser;
    next();
  } catch (error) {
    console.error('Token verification failed:', error);
    return res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
};

export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  const token = authHeader.slice(7).trim();
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    const email = decoded.email || `${decoded.uid}@users.local`;
    req.dbUser = await getOrCreateUser(decoded.uid, email, decoded.name);
  } catch {
    // Ignore optional auth failure for public endpoints
  }
  next();
};

export const requireStaff = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.dbUser || !isStaffRole(req.dbUser.role)) {
    return res.status(403).json({ error: 'Administrative or staff authorization required.' });
  }
  next();
};
