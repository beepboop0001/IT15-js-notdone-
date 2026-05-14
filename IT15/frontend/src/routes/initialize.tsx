import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { PasswordStrengthIndicator } from '@/components/password-strength';
import { validatePassword } from '@/lib/password-validator';
import type { InitializeSuperAdminDto } from '@/lib/api-types';

export const Route = createFileRoute('/initialize')({
  component: InitializePage,
});

function InitializePage() {
  const navigate = useNavigate();
  const [needsInit, setNeedsInit] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState<InitializeSuperAdminDto>({
    name: '',
    username: '',
    password: '',
    email: '',
    phone: '',
  });

  // Check if system needs initialization
  useEffect(() => {
    const checkInitStatus = async () => {
      try {
        const res = await fetch('https://localhost:7012/api/superadmin/needs-initialization');
        if (res.ok) {
          const data = await res.json();
          setNeedsInit(data.needsInitialization);
          
          // If already initialized, redirect to login
          if (!data.needsInitialization) {
            navigate({ to: '/login' });
          }
        }
      } catch (err) {
        console.error('Failed to check initialization status:', err);
        setError('Failed to connect to server. Please try again.');
      }
    };

    checkInitStatus();
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate password
    const passwordValidation = validatePassword(formData.password);
    if (!passwordValidation.isValid) {
      setError(passwordValidation.errors.join(' '));
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('https://localhost:7012/api/superadmin/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        // Success! Redirect to login
        alert('System initialized successfully! You can now sign in.');
        navigate({ to: '/login' });
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to initialize system.');
      }
    } catch (err) {
      console.error('Initialization error:', err);
      setError('Failed to connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Show loading state while checking
  if (needsInit === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 to-orange-100">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">Checking system status...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 to-orange-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">System Initialization</CardTitle>
          <CardDescription>
            Welcome to Brewlytics! Create the first SuperAdmin account to get started.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="John Doe"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                required
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="admin"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="admin@example.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone (Optional)</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+63 900 000 0000"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Enter a strong password"
              />
              <PasswordStrengthIndicator password={formData.password} />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Initializing...' : 'Initialize System'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
