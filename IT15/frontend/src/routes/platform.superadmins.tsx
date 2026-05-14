import { createFileRoute } from '@tanstack/react-router';
import { useState, useEffect } from 'react';
import { PlatformShell } from '@/components/platform-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { PasswordStrengthIndicator } from '@/components/password-strength';
import { validatePassword } from '@/lib/password-validator';
import { useSession } from '@/lib/auth-store';
import type { SuperAdminDto, CreateSuperAdminDto, DeactivateSuperAdminDto } from '@/lib/api-types';
import { UserPlus, ShieldAlert, ShieldCheck } from 'lucide-react';

export const Route = createFileRoute('/platform/superadmins')({
  component: () => (
    <PlatformShell>
      <SuperAdminsPage />
    </PlatformShell>
  ),
});

function SuperAdminsPage() {
  const { user: session } = useSession();
  const [superAdmins, setSuperAdmins] = useState<SuperAdminDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');
  const [formData, setFormData] = useState<CreateSuperAdminDto>({
    name: '',
    username: '',
    password: '',
    email: '',
    phone: '',
  });

  const fetchSuperAdmins = async () => {
    if (!session) return;

    try {
      const res = await fetch('https://localhost:7012/api/superadmin', {
        headers: { 'X-User-Id': session.userId.toString() },
      });

      if (res.ok) {
        const data = await res.json();
        setSuperAdmins(data);
      } else {
        setError('Failed to load SuperAdmin accounts.');
      }
    } catch (err) {
      console.error('Failed to fetch SuperAdmins:', err);
      setError('Failed to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuperAdmins();
  }, [session]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');

    // Validate password
    const passwordValidation = validatePassword(formData.password);
    if (!passwordValidation.isValid) {
      setCreateError(passwordValidation.errors.join(' '));
      return;
    }

    setCreateLoading(true);

    try {
      const res = await fetch('https://localhost:7012/api/superadmin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Id': session!.userId.toString(),
        },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        // Success! Refresh list and close dialog
        await fetchSuperAdmins();
        setCreateDialogOpen(false);
        setFormData({
          name: '',
          username: '',
          password: '',
          email: '',
          phone: '',
        });
      } else {
        const data = await res.json();
        setCreateError(data.error || 'Failed to create SuperAdmin account.');
      }
    } catch (err) {
      console.error('Create error:', err);
      setCreateError('Failed to connect to server.');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDeactivate = async (userId: number, reason: string) => {
    if (!session) return;

    try {
      const payload: DeactivateSuperAdminDto = { reason };
      const res = await fetch(`https://localhost:7012/api/superadmin/${userId}/deactivate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Id': session.userId.toString(),
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        // Refresh list
        await fetchSuperAdmins();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to deactivate account.');
      }
    } catch (err) {
      console.error('Deactivate error:', err);
      alert('Failed to connect to server.');
    }
  };

  const handleReactivate = async (userId: number) => {
    if (!session) return;

    try {
      const res = await fetch(`https://localhost:7012/api/superadmin/${userId}/reactivate`, {
        method: 'POST',
        headers: { 'X-User-Id': session.userId.toString() },
      });

      if (res.ok) {
        // Refresh list
        await fetchSuperAdmins();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to reactivate account.');
      }
    } catch (err) {
      console.error('Reactivate error:', err);
      alert('Failed to connect to server.');
    }
  };

  if (loading) {
    return <div className="p-6">Loading SuperAdmin accounts...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">SuperAdmin Accounts</h1>
          <p className="text-muted-foreground">
            Manage platform administrator accounts and backup accounts
          </p>
        </div>

        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="mr-2 h-4 w-4" />
              Create Backup Account
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Backup SuperAdmin</DialogTitle>
              <DialogDescription>
                Create an additional SuperAdmin account for redundancy and security.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {createError && (
                <Alert variant="destructive">
                  <AlertDescription>{createError}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="create-name">Full Name</Label>
                <Input
                  id="create-name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="John Doe"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="create-username">Username</Label>
                <Input
                  id="create-username"
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="backup.admin"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="create-email">Email</Label>
                <Input
                  id="create-email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="backup@example.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="create-phone">Phone (Optional)</Label>
                <Input
                  id="create-phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+63 900 000 0000"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="create-password">Password</Label>
                <Input
                  id="create-password"
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="Enter a strong password"
                />
                <PasswordStrengthIndicator password={formData.password} />
              </div>

              <div className="flex gap-2 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreateDialogOpen(false)}
                  disabled={createLoading}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createLoading}>
                  {createLoading ? 'Creating...' : 'Create Account'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4">
        {superAdmins.map((admin) => (
          <Card key={admin.userId}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2">
                    {admin.name}
                    {admin.isActive ? (
                      <Badge variant="default" className="bg-green-500">
                        <ShieldCheck className="mr-1 h-3 w-3" />
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="destructive">
                        <ShieldAlert className="mr-1 h-3 w-3" />
                        Deactivated
                      </Badge>
                    )}
                    {admin.userId === session?.userId && (
                      <Badge variant="outline">You</Badge>
                    )}
                  </CardTitle>
                  <CardDescription>@{admin.username}</CardDescription>
                </div>

                <div className="flex gap-2">
                  {admin.isActive && admin.userId !== session?.userId && (
                    <DeactivateDialog
                      adminName={admin.name}
                      onConfirm={(reason) => handleDeactivate(admin.userId, reason)}
                    />
                  )}
                  {!admin.isActive && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReactivate(admin.userId)}
                    >
                      Reactivate
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <dt className="text-muted-foreground">Email:</dt>
                <dd>{admin.email || 'N/A'}</dd>
                <dt className="text-muted-foreground">Phone:</dt>
                <dd>{admin.phone || 'N/A'}</dd>
                <dt className="text-muted-foreground">Created:</dt>
                <dd>{new Date(admin.createdAt).toLocaleDateString()}</dd>
                {admin.deactivatedAt && (
                  <>
                    <dt className="text-muted-foreground">Deactivated:</dt>
                    <dd>{new Date(admin.deactivatedAt).toLocaleDateString()}</dd>
                    <dt className="text-muted-foreground">Reason:</dt>
                    <dd className="col-span-1">{admin.deactivationReason}</dd>
                  </>
                )}
              </dl>
            </CardContent>
          </Card>
        ))}
      </div>

      {superAdmins.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">No SuperAdmin accounts found.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function DeactivateDialog({
  adminName,
  onConfirm,
}: {
  adminName: string;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [open, setOpen] = useState(false);

  const handleConfirm = () => {
    if (!reason.trim()) {
      alert('Please provide a reason for deactivation.');
      return;
    }
    onConfirm(reason);
    setOpen(false);
    setReason('');
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="destructive">
          Deactivate
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Deactivate SuperAdmin Account</AlertDialogTitle>
          <AlertDialogDescription>
            You are about to deactivate <strong>{adminName}</strong>. This account will no longer
            be able to sign in. You can reactivate it later if needed.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-2">
          <Label htmlFor="deactivate-reason">Reason for Deactivation</Label>
          <Textarea
            id="deactivate-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Account compromised, employee left, etc."
            rows={3}
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            Deactivate Account
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
