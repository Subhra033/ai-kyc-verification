import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useToast } from '../hooks/useToast';
import ThemeToggle from '../components/ThemeToggle';
import { 
  Shield, 
  CreditCard, 
  Smartphone, 
  Globe, 
  Star, 
  CheckCircle, 
  ArrowRight, 
  ChevronLeft, 
  ChevronRight,
  Lock,
  Zap,
  Gift,
  Users,
  TrendingUp,
  Award,
  Phone,
  Mail,
  MapPin,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  Menu,
  X,
  Headphones,
  BarChart3
} from 'lucide-react';

const VeriTrustBankLanding = () => {
  const navigate = useNavigate();
  const { login, user, setUser } = useAuthStore();
  const { toast } = useToast();
  
  // Redirect logged-in users to dashboard
  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    accountType: 'savings'
  });

  const [validationErrors, setValidationErrors] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: ''
  });

  // Carousel offers data with royalty-free images and enhanced styling
  const offers = [
    {
      id: 1,
      title: "Zero Balance Account",
      description: "No minimum balance required. Start banking with just ₹0! Enjoy complete freedom with our revolutionary zero-balance banking.",
      icon: <Shield className="w-12 h-12 text-blue-600 dark:text-blue-400" />,
      image: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2126&q=80",
      bgColor: "bg-gradient-to-br from-blue-50 via-blue-100 to-indigo-100 dark:from-blue-900/80 dark:via-blue-800/80 dark:to-indigo-900/80",
      borderColor: "border-blue-200 dark:border-blue-500",
      badge: "Most Popular",
      badgeColor: "bg-blue-600 dark:bg-blue-500"
    },
    {
      id: 2,
      title: "Instant Digital Banking",
      description: "Get your account activated within 5 minutes. Experience lightning-fast digital banking with cutting-edge technology.",
      icon: <Zap className="w-12 h-12 text-green-600 dark:text-green-400" />,
      image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
      bgColor: "bg-gradient-to-br from-green-50 via-green-100 to-emerald-100 dark:from-green-900/80 dark:via-green-800/80 dark:to-emerald-900/80",
      borderColor: "border-green-200 dark:border-green-500",
      badge: "Fastest",
      badgeColor: "bg-green-600 dark:bg-green-500"
    },
    {
      id: 3,
      title: "Premium Debit Card",
      description: "Get a premium debit card with zero annual fees. Enjoy exclusive rewards, cashback, and worldwide acceptance.",
      icon: <CreditCard className="w-12 h-12 text-purple-600 dark:text-purple-400" />,
      image: "https://images.unsplash.com/photo-1563013544-824ae1b704d3?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
      bgColor: "bg-gradient-to-br from-purple-50 via-purple-100 to-violet-100 dark:from-purple-900/80 dark:via-purple-800/80 dark:to-violet-900/80",
      borderColor: "border-purple-200 dark:border-purple-500",
      badge: "Premium",
      badgeColor: "bg-purple-600 dark:bg-purple-500"
    },
    {
      id: 4,
      title: "High Interest Rates",
      description: "Earn up to 7.5% interest on your savings. Watch your money grow faster with our competitive rates.",
      icon: <TrendingUp className="w-12 h-12 text-orange-600 dark:text-orange-400" />,
      image: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2111&q=80",
      bgColor: "bg-gradient-to-br from-orange-50 via-orange-100 to-amber-100 dark:from-orange-900/80 dark:via-orange-800/80 dark:to-amber-900/80",
      borderColor: "border-orange-200 dark:border-orange-500",
      badge: "Best Rate",
      badgeColor: "bg-orange-600 dark:bg-orange-500"
    },
    {
      id: 5,
      title: "24/7 Customer Support",
      description: "Round-the-clock support from our expert team. Get help whenever you need it, day or night.",
      icon: <Headphones className="w-12 h-12 text-teal-600 dark:text-teal-400" />,
      image: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
      bgColor: "bg-gradient-to-br from-teal-50 via-teal-100 to-cyan-100 dark:from-teal-900/80 dark:via-teal-800/80 dark:to-cyan-900/80",
      borderColor: "border-teal-200 dark:border-teal-500",
      badge: "Always There",
      badgeColor: "bg-teal-600 dark:bg-teal-500"
    },
    {
      id: 6,
      title: "Investment Opportunities",
      description: "Access to premium investment products. Grow your wealth with our expert financial guidance.",
      icon: <BarChart3 className="w-12 h-12 text-indigo-600 dark:text-indigo-400" />,
      image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
      bgColor: "bg-gradient-to-br from-indigo-50 via-indigo-100 to-blue-100 dark:from-indigo-900/80 dark:via-indigo-800/80 dark:to-blue-900/80",
      borderColor: "border-indigo-200 dark:border-indigo-500",
      badge: "Smart Invest",
      badgeColor: "bg-indigo-600 dark:bg-indigo-500"
    }
  ];

  // Auto-rotate carousel
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % offers.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [offers.length]);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % offers.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + offers.length) % offers.length);
  };

  // Function to convert text to proper case (first letter of each word capitalized)
  const toProperCase = (text) => {
    return text
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    // Apply auto camel case for firstName and lastName
    let processedValue = value;
    if (name === 'firstName' || name === 'lastName') {
      processedValue = toProperCase(value);
    }
    
    setFormData({
      ...formData,
      [name]: processedValue
    });

    // Real-time validation
    let error = '';
    
    if (name === 'firstName') {
      if (processedValue.trim().length > 0 && processedValue.trim().length < 2) {
        error = 'First name must be at least 2 characters';
      }
    } else if (name === 'lastName') {
      if (processedValue.trim().length > 0 && processedValue.trim().length < 2) {
        error = 'Last name must be at least 2 characters';
      }
    } else if (name === 'email') {
      if (processedValue.trim().length > 0) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(processedValue)) {
          error = 'Please enter a valid email address';
        }
      }
    } else if (name === 'phone') {
      if (processedValue.trim().length > 0) {
        const phoneRegex = /^(\+91[\-\s]?)?[789]\d{9}$/;
        if (!phoneRegex.test(processedValue)) {
          error = 'Please enter a valid Indian phone number (10 digits starting with 7, 8, or 9)';
        }
      }
    }

    setValidationErrors(prev => ({
      ...prev,
      [name]: error
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Basic form validation
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim() || !formData.phone.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please fill in all required fields.',
        variant: 'destructive',
      });
      return;
    }

    // First name validation (minimum 2 characters)
    if (formData.firstName.trim().length < 2) {
      toast({
        title: 'Invalid First Name',
        description: 'First name must be at least 2 characters long.',
        variant: 'destructive',
      });
      return;
    }

    // Last name validation (minimum 2 characters)
    if (formData.lastName.trim().length < 2) {
      toast({
        title: 'Invalid Last Name',
        description: 'Last name must be at least 2 characters long.',
        variant: 'destructive',
      });
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      toast({
        title: 'Invalid Email',
        description: 'Please enter a valid email address.',
        variant: 'destructive',
      });
      return;
    }

    // Phone validation (Indian format)
    const phoneRegex = /^(\+91[\-\s]?)?[789]\d{9}$/;
    if (!phoneRegex.test(formData.phone)) {
      toast({
        title: 'Invalid Phone Number',
        description: 'Please enter a valid Indian phone number (10 digits starting with 7, 8, or 9).',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('http://localhost:5001/api/auth/create-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (result.success) {
        // Clear validation errors on success
        setValidationErrors({
          firstName: '',
          lastName: '',
          email: '',
          phone: ''
        });
        
        // Set the user and token directly for SSO
        setUser(result.data);
        
        if (result.data.emailSent) {
          // Email was sent successfully
          toast({
            title: '🎉 Account Created Successfully!',
            description: 'Welcome to VeriTrust Bank! Please check your email for your temporary password and login instructions.',
            variant: 'default',
          });

          // Show success message
          alert(`Account Created Successfully!\n\nWelcome to VeriTrust Bank!\n\n📧 Please check your email for:\n• Your temporary password\n• Login instructions\n• Next steps to complete your account setup\n\nYou can now login to your account!`);
        } else {
          // Email failed, show fallback message
          toast({
            title: '🎉 Account Created Successfully!',
            description: 'Welcome to VeriTrust Bank! Please contact support for your temporary password.',
            variant: 'default',
          });

          alert(`Account Created Successfully!\n\nWelcome to VeriTrust Bank!\n\n⚠️ We couldn't send the welcome email.\nPlease contact support for your temporary password.\n\nYou can still login to your account!`);
        }

        // Redirect to dashboard
        navigate('/dashboard');
      } else {
        // Handle specific error cases
        if (result.message && result.message.includes('already exists')) {
          toast({
            title: 'Email Already Exists',
            description: 'An account with this email already exists. Please use a different email address or try logging in instead.',
            variant: 'destructive',
          });
        } else if (result.details && result.details.length > 0) {
          // Handle validation errors from backend
          const errorMessages = result.details.map(detail => detail.msg).join(', ');
          toast({
            title: 'Validation Error',
            description: errorMessages,
            variant: 'destructive',
          });
        } else {
          toast({
            title: 'Account Creation Failed',
            description: result.message || 'An error occurred while creating your account.',
            variant: 'destructive',
          });
        }
      }
    } catch (error) {
      console.error('Error creating account:', error);
      toast({
        title: 'Error',
        description: 'An unexpected error occurred. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
      // Clear validation errors after submission attempt
      setValidationErrors({
        firstName: '',
        lastName: '',
        email: '',
        phone: ''
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
            {/* Navigation */}
      <nav className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                    <Shield className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">VeriTrust Bank</span>
                </div>
              </div>
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden md:block">
              <div className="ml-10 flex items-baseline space-x-4">
                <a href="#features" className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 px-3 py-2 rounded-md text-sm font-medium transition-colors">Features</a>
                <a href="#offers" className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 px-3 py-2 rounded-md text-sm font-medium transition-colors">Offers</a>
                <a href="#about" className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 px-3 py-2 rounded-md text-sm font-medium transition-colors">About</a>
                <a href="#contact" className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 px-3 py-2 rounded-md text-sm font-medium transition-colors">Contact</a>
                <button 
                  onClick={() => navigate('/login')}
                  className="text-gray-700 dark:text-gray-300 hover:text-green-600 dark:hover:text-green-400 px-3 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Resume KYC
                </button>
              </div>
            </div>

            {/* Theme Toggle */}
            <div className="hidden md:block">
              <ThemeToggle />
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden flex items-center space-x-2">
              <ThemeToggle />
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 p-2"
              >
                {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

                         {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
            <div className="px-2 pt-2 pb-3 space-y-1">
              <a href="#features" className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 block px-3 py-2 rounded-md text-base font-medium">Features</a>
              <a href="#offers" className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 block px-3 py-2 rounded-md text-base font-medium">Offers</a>
              <a href="#about" className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 block px-3 py-2 rounded-md text-base font-medium">About</a>
              <a href="#contact" className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 block px-3 py-2 rounded-md text-base font-medium">Contact</a>
              <button 
                onClick={() => navigate('/login')}
                className="text-gray-700 dark:text-gray-300 hover:text-green-600 dark:hover:text-green-400 block px-3 py-2 rounded-md text-base font-medium w-full text-left"
              >
                Resume KYC
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80" 
            alt="Banking Background" 
            className="w-full h-full object-cover blur-sm"
          />
          {/* Simple Overlay */}
          <div className="absolute inset-0 bg-black/50"></div>
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="inline-flex items-center px-4 py-2 bg-white/10 backdrop-blur-sm text-white rounded-full text-sm font-medium border border-white/20">
                  <Star className="w-4 h-4 mr-2" />
                  Trusted by 2M+ Customers
                </div>
                <h1 className="text-5xl lg:text-6xl font-bold text-white leading-tight">
                  Open Your
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-indigo-300"> Digital Account</span>
                  <br />
                  in Minutes
                </h1>
                <p className="text-xl text-gray-200 leading-relaxed">
                  Experience the future of banking with VeriTrust Bank. No minimum balance required, 
                  instant account activation, and premium banking services at your fingertips.
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <button 
                  onClick={() => document.getElementById('account-form').scrollIntoView({ behavior: 'smooth' })}
                  className="inline-flex items-center justify-center px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-500 dark:to-indigo-500 text-white font-semibold rounded-lg hover:from-blue-700 hover:to-indigo-700 dark:hover:from-blue-600 dark:hover:to-indigo-600 transition-all duration-200 transform hover:scale-105 shadow-lg"
                >
                  Open Account Now
                  <ArrowRight className="ml-2 w-5 h-5" />
                </button>
                <button 
                  onClick={() => navigate('/login')}
                  className="inline-flex items-center justify-center px-8 py-4 bg-white/10 backdrop-blur-sm text-white font-semibold rounded-lg border-2 border-white/30 hover:bg-white/20 hover:border-white/50 transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl"
                >
                  <Shield className="mr-2 w-5 h-5" />
                  Resume KYC
                </button>
              </div>

              <div className="flex items-center space-x-8 text-sm text-gray-200">
                <div className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
                  No Minimum Balance
                </div>
                <div className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
                  Instant Activation
                </div>
                <div className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
                  Zero Hidden Fees
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="relative z-10">
                <img 
                  src="https://images.unsplash.com/photo-1563013544-824ae1b704d3?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80" 
                  alt="Digital Banking" 
                  className="w-full h-96 object-cover rounded-2xl shadow-2xl"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Offers Carousel */}
      <section id="offers" className="py-20 bg-gradient-to-br from-indigo-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-indigo-900/20 dark:to-purple-900/20 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Exclusive Offers for You
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Discover amazing benefits that make banking with VeriTrust Bank truly special
            </p>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-2xl">
              <div 
                className="flex transition-transform duration-500 ease-in-out"
                style={{ transform: `translateX(-${currentSlide * 100}%)` }}
              >
                {offers.map((offer, index) => (
                  <div key={offer.id} className="w-full flex-shrink-0">
                    <div className="px-4">
                      <div className={`${offer.bgColor} ${offer.borderColor} border-2 rounded-2xl overflow-hidden shadow-2xl dark:shadow-2xl backdrop-blur-sm relative group hover:scale-105 hover:-translate-y-2 transition-all duration-300 ${index === currentSlide ? 'ring-4 ring-blue-500/30 dark:ring-blue-400/30' : ''}`}>
                        {/* Background Image */}
                        <div className="absolute inset-0 opacity-10 group-hover:opacity-20 transition-opacity duration-300">
                          <img 
                            src={offer.image} 
                            alt={offer.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        
                        {/* Badge */}
                        {offer.badge && (
                          <div className={`absolute top-4 right-4 ${offer.badgeColor} text-white px-3 py-1 rounded-full text-sm font-semibold shadow-lg`}>
                            {offer.badge}
                          </div>
                        )}
                        
                        <div className="relative z-10 p-8 text-center">
                          <div className="flex justify-center mb-6">
                            <div className="p-4 bg-white/80 dark:bg-gray-800/80 rounded-2xl shadow-lg backdrop-blur-sm">
                              {offer.icon}
                            </div>
                          </div>
                          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">{offer.title}</h3>
                          <p className="text-lg text-gray-600 dark:text-gray-200 leading-relaxed">{offer.description}</p>
                          
                          {/* Call to Action */}
                          <button 
                            onClick={() => document.getElementById('account-form').scrollIntoView({ behavior: 'smooth' })}
                            className="mt-6 inline-flex items-center px-6 py-3 bg-white/90 dark:bg-gray-800/90 text-gray-900 dark:text-white font-semibold rounded-lg hover:bg-white dark:hover:bg-gray-800 transition-all duration-200 shadow-lg backdrop-blur-sm border border-gray-200 dark:border-gray-600"
                          >
                            Get Started
                            <ArrowRight className="ml-2 w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Carousel Controls */}
            <button
              onClick={prevSlide}
              className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/95 dark:bg-gray-800/95 backdrop-blur-md p-4 rounded-full shadow-xl hover:bg-white dark:hover:bg-gray-800 hover:scale-110 transition-all duration-200 border border-gray-200 dark:border-gray-600 hover:shadow-2xl"
            >
              <ChevronLeft className="w-6 h-6 text-gray-700 dark:text-gray-200" />
            </button>
            <button
              onClick={nextSlide}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/95 dark:bg-gray-800/95 backdrop-blur-md p-4 rounded-full shadow-xl hover:bg-white dark:hover:bg-gray-800 hover:scale-110 transition-all duration-200 border border-gray-200 dark:border-gray-600 hover:shadow-2xl"
            >
              <ChevronRight className="w-6 h-6 text-gray-700 dark:text-gray-200" />
            </button>

            {/* Dots */}
            <div className="flex justify-center mt-8 space-x-3">
              {offers.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`rounded-full transition-all duration-300 hover:scale-125 ${
                    index === currentSlide 
                      ? 'w-12 h-3 bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 shadow-lg' 
                      : 'w-3 h-3 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-gray-50 dark:bg-gray-800 relative overflow-hidden">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-45 dark:opacity-30"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1554224155-6726b3ff858f?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80')`
          }}
        />
        {/* Overlay for better text readability */}
        <div className="absolute inset-0 bg-gradient-to-br from-gray-50/70 to-gray-100/70 dark:from-gray-800/70 dark:to-gray-900/70" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Why Choose VeriTrust Bank?
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Experience banking that puts you first with our innovative features and services
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center mb-6">
                <Smartphone className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Mobile Banking</h3>
              <p className="text-gray-600 dark:text-gray-300">Bank anywhere, anytime with our award-winning mobile app. Transfer money, pay bills, and manage your account with just a few taps.</p>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center mb-6">
                <Lock className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Bank-Grade Security</h3>
              <p className="text-gray-600 dark:text-gray-300">Your money and data are protected with military-grade encryption and multi-factor authentication. Sleep soundly knowing your finances are secure.</p>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center mb-6">
                <Globe className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Global Access</h3>
              <p className="text-gray-600 dark:text-gray-300">Access your account from anywhere in the world. Send money internationally with competitive exchange rates and low fees.</p>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center mb-6">
                <Gift className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Rewards Program</h3>
              <p className="text-gray-600 dark:text-gray-300">Earn points on every transaction and redeem them for cashback, gift cards, or travel rewards. The more you bank, the more you earn.</p>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center mb-6">
                <Users className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">24/7 Support</h3>
              <p className="text-gray-600 dark:text-gray-300">Our dedicated customer support team is available round the clock to help you with any questions or concerns. We're here when you need us.</p>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg flex items-center justify-center mb-6">
                <Award className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Award-Winning Service</h3>
              <p className="text-gray-600 dark:text-gray-300">Recognized as the best digital bank for customer satisfaction and innovation. Join millions of satisfied customers worldwide.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Account Creation Form */}
      <section id="account-form" className="py-20 bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-800 dark:to-indigo-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">
              Ready to Get Started?
            </h2>
            <p className="text-xl text-blue-100 dark:text-blue-200 max-w-2xl mx-auto">
              Fill out the form below and we'll guide you through the account opening process. 
              It only takes a few minutes to start your banking journey with us.
            </p>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-2xl">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    First Name *
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    required
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 ${
                      validationErrors.firstName 
                        ? 'border-red-500 focus:ring-red-500' 
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                    placeholder="Enter your first name"
                  />
                  {validationErrors.firstName && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {validationErrors.firstName}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    required
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 ${
                      validationErrors.lastName 
                        ? 'border-red-500 focus:ring-red-500' 
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                    placeholder="Enter your last name"
                  />
                  {validationErrors.lastName && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {validationErrors.lastName}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 ${
                      validationErrors.email 
                        ? 'border-red-500 focus:ring-red-500' 
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                    placeholder="Enter your email address"
                  />
                  {validationErrors.email && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {validationErrors.email}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    required
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 ${
                      validationErrors.phone 
                        ? 'border-red-500 focus:ring-red-500' 
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                    placeholder="Enter your phone number"
                  />
                  {validationErrors.phone && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {validationErrors.phone}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Account Type *
                </label>
                <select
                  name="accountType"
                  value={formData.accountType}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                >
                  <option value="savings">Savings Account</option>
                  <option value="current">Current Account</option>
                  <option value="salary">Salary Account</option>
                  <option value="student">Student Account</option>
                </select>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-4">
                <div className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 mr-3 flex-shrink-0" />
                  <div className="text-sm text-blue-800 dark:text-blue-200">
                    <p className="font-medium mb-1">What happens next?</p>
                    <p>After submitting this form, your account will be created instantly and you'll be automatically logged in to our secure KYC verification system where you can complete your account setup with document verification.</p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-500 dark:to-indigo-500 text-white font-semibold py-4 px-8 rounded-lg hover:from-blue-700 hover:to-indigo-700 dark:hover:from-blue-600 dark:hover:to-indigo-600 transition-all duration-200 transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {isSubmitting ? (
                  <>
                    <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    Creating Account...
                  </>
                ) : (
                  <>
                    Continue to KYC Verification
                    <ArrowRight className="inline ml-2 w-5 h-5" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-6">
                About VeriTrust Bank
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 mb-6">
                Founded in 2020, VeriTrust Bank has revolutionized the banking industry by making financial services accessible to everyone. We believe that banking should be simple, secure, and available to all.
              </p>
              <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
                Our mission is to provide innovative banking solutions that empower individuals and businesses to achieve their financial goals. With cutting-edge technology and customer-centric approach, we're building the future of banking.
              </p>
              
              <div className="grid grid-cols-2 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-2">2M+</div>
                  <div className="text-gray-600 dark:text-gray-400">Happy Customers</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-2">₹50B+</div>
                  <div className="text-gray-600 dark:text-gray-400">Assets Under Management</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-2">99.9%</div>
                  <div className="text-gray-600 dark:text-gray-400">Uptime</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-2">24/7</div>
                  <div className="text-gray-600 dark:text-gray-400">Customer Support</div>
                </div>
              </div>
            </div>

            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1554224155-6726b3ff858f?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2071&q=80" 
                alt="Modern Banking" 
                className="w-full h-96 object-cover rounded-2xl shadow-xl"
              />
              <div className="absolute -bottom-4 -left-4 w-64 h-64 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-full opacity-20 blur-3xl"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="bg-gray-900 dark:bg-black text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="col-span-2">
              <div className="flex items-center space-x-2 mb-6">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 dark:from-blue-500 dark:to-indigo-500 rounded-lg flex items-center justify-center">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold">VeriTrust Bank</span>
              </div>
              <p className="text-gray-400 dark:text-gray-300 mb-6 max-w-md">
                Experience the future of banking with VeriTrust Bank. Secure, fast, and designed for the modern world.
              </p>
              <div className="flex space-x-4">
                <a href="#" className="text-gray-400 dark:text-gray-300 hover:text-white transition-colors">
                  <Facebook className="w-5 h-5" />
                </a>
                <a href="#" className="text-gray-400 dark:text-gray-300 hover:text-white transition-colors">
                  <Twitter className="w-5 h-5" />
                </a>
                <a href="#" className="text-gray-400 dark:text-gray-300 hover:text-white transition-colors">
                  <Instagram className="w-5 h-5" />
                </a>
                <a href="#" className="text-gray-400 dark:text-gray-300 hover:text-white transition-colors">
                  <Linkedin className="w-5 h-5" />
                </a>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
              <ul className="space-y-2">
                <li><a href="#features" className="text-gray-400 dark:text-gray-300 hover:text-white transition-colors">Features</a></li>
                <li><a href="#offers" className="text-gray-400 dark:text-gray-300 hover:text-white transition-colors">Offers</a></li>
                <li><a href="#about" className="text-gray-400 dark:text-gray-300 hover:text-white transition-colors">About Us</a></li>
                <li><a href="#contact" className="text-gray-400 dark:text-gray-300 hover:text-white transition-colors">Contact</a></li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Contact Info</h3>
              <div className="space-y-3">
                <div className="flex items-center text-gray-400 dark:text-gray-300">
                  <Phone className="w-4 h-4 mr-3" />
                  <span>1800-VERITRUST</span>
                </div>
                <div className="flex items-center text-gray-400 dark:text-gray-300">
                  <Mail className="w-4 h-4 mr-3" />
                  <span>support@veritrust.com</span>
                </div>
                <div className="flex items-center text-gray-400 dark:text-gray-300">
                  <MapPin className="w-4 h-4 mr-3" />
                  <span>Mumbai, India</span>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-800 dark:border-gray-700 mt-12 pt-8 text-center text-gray-400 dark:text-gray-300">
            <p>&copy; 2024 VeriTrust Bank. All rights reserved. | Privacy Policy | Terms of Service</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default VeriTrustBankLanding; 