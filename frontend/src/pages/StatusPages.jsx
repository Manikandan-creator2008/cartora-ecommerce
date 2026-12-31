import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ShieldOff } from 'lucide-react';
import { EmptyState } from '../components/UiStates.jsx';

export function NotFoundPage() {
  return (
    <div className="container page-section">
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="The page you requested does not exist or may have moved."
        action={<Link to="/" className="btn btn-primary">Back to Home</Link>}
      />
    </div>
  );
}

export function UnauthorizedPage() {
  return (
    <div className="container page-section">
      <EmptyState
        icon={ShieldOff}
        title="Access restricted"
        description="Your current account role does not have permission to open this area."
        action={<Link to="/" className="btn btn-primary">Go to Home</Link>}
      />
    </div>
  );
}
