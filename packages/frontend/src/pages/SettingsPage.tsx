import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { whiteLabelApi, usersApi } from '../services/api';
import { useAuthStore } from '../stores/auth';

interface WhiteLabelSettings {
  brandName: string;
  primaryColor: string;
  logo?: string;
}

interface ProfileData {
  firstName: string;
  lastName: string;
  email: string;
}

export const SettingsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [profileData, setProfileData] = useState<ProfileData>({
    firstName: '',
    lastName: '',
    email: ''
  });
  const [whiteLabelSettings, setWhiteLabelSettings] = useState<WhiteLabelSettings>({
    brandName: '',
    primaryColor: '#3B82F6'
  });
  const [isLoading, setIsLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Load profile data
      if (user) {
        setProfileData({
          firstName: user.firstName || '',
          lastName: user.lastName || '',
          email: user.email || ''
        });
      }

      // Load white label settings
      const whiteLabelResponse = await whiteLabelApi.getSettings();
      if (whiteLabelResponse.settings) {
        setWhiteLabelSettings(whiteLabelResponse.settings);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const handleProfileSave = async () => {
    setProfileLoading(true);
    try {
      await usersApi.updateProfile(profileData);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleWhiteLabelSave = async () => {
    setIsLoading(true);
    try {
      await whiteLabelApi.updateSettings(whiteLabelSettings);
      toast.success('Branding updated successfully');
      
      // Update the page title to reflect new brand name
      if (whiteLabelSettings.brandName) {
        document.title = whiteLabelSettings.brandName;
      }
    } catch (error) {
      toast.error('Failed to update branding');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    try {
      const response = await whiteLabelApi.uploadLogo(file);
      setWhiteLabelSettings(prev => ({
        ...prev,
        logo: response.logoUrl
      }));
      toast.success('Logo uploaded successfully');
    } catch (error) {
      toast.error('Failed to upload logo');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600">Manage your account and workflow platform settings.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile Settings</CardTitle>
            <CardDescription>
              Update your personal information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input 
                  id="firstName" 
                  placeholder="John"
                  value={profileData.firstName}
                  onChange={(e) => setProfileData(prev => ({ ...prev, firstName: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input 
                  id="lastName" 
                  placeholder="Doe"
                  value={profileData.lastName}
                  onChange={(e) => setProfileData(prev => ({ ...prev, lastName: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="john@example.com"
                value={profileData.email}
                onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
              />
            </div>
            <Button onClick={handleProfileSave} disabled={profileLoading}>
              {profileLoading ? 'Saving...' : 'Save Changes'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>White Label Settings</CardTitle>
            <CardDescription>
              Customize the platform branding
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="brandName">Brand Name</Label>
              <Input 
                id="brandName" 
                placeholder="Your Company Name"
                value={whiteLabelSettings.brandName}
                onChange={(e) => setWhiteLabelSettings(prev => ({ ...prev, brandName: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="primaryColor">Primary Color</Label>
              <Input 
                id="primaryColor" 
                type="color" 
                value={whiteLabelSettings.primaryColor}
                onChange={(e) => setWhiteLabelSettings(prev => ({ ...prev, primaryColor: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="logo">Logo Upload</Label>
              <Input 
                id="logo" 
                type="file" 
                accept="image/*"
                onChange={handleLogoUpload}
              />
              {whiteLabelSettings.logo && (
                <div className="mt-2">
                  <img src={whiteLabelSettings.logo} alt="Current logo" className="h-12 w-auto" />
                </div>
              )}
            </div>
            <Button onClick={handleWhiteLabelSave} disabled={isLoading}>
              {isLoading ? 'Updating...' : 'Update Branding'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};