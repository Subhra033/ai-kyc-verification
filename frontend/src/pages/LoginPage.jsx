import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Shield, User, Building2, ArrowLeft } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import ThemeToggle from '../components/ThemeToggle';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('customer');
  
  const { login } = useAuthStore();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const result = await login(email, password);
      
      if (result.success) {
        toast({
          title: 'Login successful',
          description: 'Welcome to VeriKYC AI!',
        });
        
        // Check if user is a customer and has submitted KYC
        if (activeTab === 'customer') {
          try {
            // Get the token from the auth store using proper hook pattern
            const { token: currentToken } = useAuthStore();
            
            if (currentToken) {
              // Get KYC status to determine redirect
              const response = await fetch('/api/kyc/status', {
                headers: {
                  'Authorization': `Bearer ${currentToken}`
                }
              });
              
              if (response.ok) {
                const kycData = await response.json();
                
                // If KYC is submitted, redirect to upload page
                if (kycData.success && kycData.data && kycData.data.status === 'pending') {
                  navigate('/upload');
                  return;
                }
              }
            }
          } catch (error) {
            console.error('Error checking KYC status:', error);
          }
        }
        
        // Default redirect to dashboard
        navigate('/dashboard');
      } else {
        toast({
          title: 'Login failed',
          description: result.error,
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const demoCredentials = {
    customer: {
      email: 'customer@demo.com',
      password: 'demo123'
    },
    verifier: {
      email: 'verifier1@veritrustbank.com',
      password: 'admin123'
    },
    admin: {
      email: 'admin@veritrustbank.com',
      password: 'admin123'
    }
  };

  const fillDemoCredentials = (type) => {
    const creds = demoCredentials[type];
    setEmail(creds.email);
    setPassword(creds.password);
  };

    return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4 relative overflow-hidden">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-50 dark:opacity-20"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1554224155-6726b3ff858f?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80')`
        }}
      />
      {/* Overlay for better text readability */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-indigo-100/50 dark:from-gray-900/70 dark:to-gray-800/70" />
      
      {/* Back to Bank Button */}
      <div className="absolute top-4 left-4 z-20">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/')}
          className="flex items-center gap-2 bg-white/90 backdrop-blur-sm hover:bg-white dark:bg-gray-800/90 dark:hover:bg-gray-800 shadow-sm border-gray-200 dark:border-gray-700 transition-all duration-200 hover:scale-105"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Bank
        </Button>
      </div>
        
      {/* Theme Toggle */}
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>
      
      {/* Content */}
      <div className="relative z-10 w-full max-w-md">
        {/* Logo and Title */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-primary p-3 rounded-full">
              <Shield className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">VeriKYC AI</h1>
          <p className="text-gray-600 dark:text-gray-300">Advanced KYC Document Verification</p>
        </div>

        <Card className="shadow-xl">
          <CardHeader className="text-center">
            <CardTitle>Welcome Back</CardTitle>
            <CardDescription>
              Sign in to your VeriTrust Bank account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="customer" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Customer
                </TabsTrigger>
                <TabsTrigger value="verifier" className="flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  Verifier
                </TabsTrigger>
              </TabsList>

              <TabsContent value="customer" className="space-y-4">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Signing in...' : 'Sign in as Customer'}
                  </Button>
                </form>
                
                <div className="text-center space-y-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fillDemoCredentials('customer')}
                    className="text-xs"
                  >
                    Use Demo Customer Account
                  </Button>
                  
                  <div className="border-t pt-3">
                    <p className="text-sm text-gray-500 mb-2">New to VeriTrust Bank?</p>
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => navigate('/')}
                      className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      Create your account now
                    </Button>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="verifier" className="space-y-4">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="verifier-email">Email</Label>
                    <Input
                      id="verifier-email"
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="verifier-password">Password</Label>
                    <Input
                      id="verifier-password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Signing in...' : 'Sign in as Verifier'}
                  </Button>
                </form>
                
                <div className="text-center space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fillDemoCredentials('verifier')}
                    className="text-xs w-full"
                  >
                    Use Demo Verifier Account
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fillDemoCredentials('admin')}
                    className="text-xs w-full"
                  >
                    Use Demo Admin Account
                  </Button>
                </div>
              </TabsContent>
            </Tabs>

            <div className="mt-6 text-center text-sm text-gray-500">
              <p>Demo accounts are available for testing</p>
              <p className="mt-1">All accounts use password: admin123</p>
            </div>
          </CardContent>
        </Card>

        <div className="mt-8 text-center text-sm text-gray-500">
          <p>&copy; 2024 VeriTrust Bank. All rights reserved.</p>
          <p className="mt-1">Secure • Compliant • AI-Powered</p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage; 