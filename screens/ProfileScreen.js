import React, { useState, useEffect, useContext, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  Alert,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  TextInput
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { AuthContext } from '../AuthContext';
import { BASE_URL } from '../constant';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';

const ProfileScreen = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    address: '',
    phoneNumber: '',
    birthDate: null,
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const navigation = useNavigation();
  const { logout } = useContext(AuthContext);

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        await loadProfile();
      };
      loadData();
    }, [])
  )

  const loadProfile = async () => {
    setLoading(true);
    try {
      const userData = await AsyncStorage.getItem('userData');
      if (!userData) {
        throw new Error('No user data found in storage');
      }

      const { id, token } = JSON.parse(userData);
      
      const response = await fetch(`${BASE_URL}/api/get-profile/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ user_id: id })
      });

      // Check response content type
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        throw new Error(`Server returned: ${text}`);
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load profile');
      }

      setProfile(data.profile);
      setFormData({
        firstName: data.profile.first_name || '',
        lastName: data.profile.last_name || '',
        address: data.profile.address || '',
        phoneNumber: data.profile.phone_number || '',
        birthDate: data.profile.birth_date ? new Date(data.profile.birth_date) : null,
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });

    } catch (error) {
      console.error('Profile load error:', error);
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async () => {
    if (!validateForm()) return;
    
    setLoading(true);
    try {
      const userData = await AsyncStorage.getItem('userData');
      if (!userData) throw new Error('No user data found');

      const { id, token } = JSON.parse(userData);
      
      // Prepare the data object with all fields except birth_date
      const updateData = {
        user_id: id,
        first_name: formData.firstName.trim(),
        last_name: formData.lastName.trim(),
        address: formData.address.trim() || null,
        phone_number: formData.phoneNumber.trim() || null,
        // Remove birth_date from update data since it's not editable
      };

      console.log('Sending update:', updateData);

      const response = await fetch(`${BASE_URL}/update-profile/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updateData)
      });

      const data = await response.json();
      console.log('Update response:', data);

      if (!response.ok) {
        throw new Error(data.message || 'Profile update failed');
      }

      // Update the profile state with the returned data
      if (data.profile) {
        setProfile(data.profile);
        
        // Update formData with the new values
        setFormData(prev => ({
          ...prev,
          firstName: data.profile.first_name || '',
          lastName: data.profile.last_name || '',
          address: data.profile.address || '',
          phoneNumber: data.profile.phone_number || '',
          // Keep the original birthDate from profile, don't update it
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        }));
      }

      setIsEditing(false);
      Alert.alert('Success', 'Profile updated successfully');

    } catch (error) {
      console.error('Update error:', error);
      Alert.alert('Error', error.message || 'An error occurred while updating profile');
    } finally {
      setLoading(false);
    }
  };

  const updatePassword = async (userId, token) => {
    if (formData.newPassword !== formData.confirmPassword) {
      throw new Error('New passwords do not match');
    }

    const response = await fetch(`${BASE_URL}/change-password/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        user_id: userId,
        current_password: formData.currentPassword,
        new_password: formData.newPassword
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Password change failed');
    }
  };

  const validateForm = () => {
    if (!formData.firstName || !formData.firstName.trim()) {
      Alert.alert('Validation Error', 'First name is required');
      return false;
    }
    if (!formData.lastName || !formData.lastName.trim()) {
      Alert.alert('Validation Error', 'Last name is required');
      return false;
    }
    if (formData.phoneNumber && formData.phoneNumber.trim() && !/^[\d\s\-\+\(\)]+$/.test(formData.phoneNumber.trim())) {
      Alert.alert('Validation Error', 'Please enter a valid phone number');
      return false;
    }
    return true;
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    // Remove the functionality to change the date
    // if (selectedDate) {
    //   setFormData({...formData, birthDate: selectedDate});
    // }
  };

  const handleChange = (name, value) => {
    setFormData({...formData, [name]: value});
  };

  const pickImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission required', 'Please allow access to your photos');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
      });

      if (!result.canceled && result.assets?.length > 0) {
        await uploadImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Image picker error:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const uploadImage = async (uri) => {
    setLoading(true);
    try {
      const userData = await AsyncStorage.getItem('userData');
      if (!userData) throw new Error('No user data found');

      const { id, token } = JSON.parse(userData);
      
      const formData = new FormData();
      formData.append('profile_pic', {
        uri,
        name: 'profile.jpg',
        type: 'image/jpeg',
      });
      formData.append('user_id', id);

      const response = await fetch(`${BASE_URL}/upload-profile-pic/`, {
        method: 'POST',
        body: formData,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Upload failed');
      }

      // Update local profile with new image
      setProfile(prev => ({
        ...prev,
        profile_pic: data.profile_pic
      }));
      Alert.alert('Success', 'Profile picture updated!');
    } catch (error) {
      console.error('Upload error:', error);
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('userData');
    logout();
    navigation.replace('Login');
  };

  if (loading && !profile) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6200ee" />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.container}>
        <Text>No profile data available</Text>
        <TouchableOpacity 
          style={[styles.button, styles.retryButton]}
          onPress={loadProfile}
        >
          <Text style={styles.buttonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Profile Picture Section */}
      <View style={styles.avatarContainer}>
        {profile.profile_pic ? (
          <Image source={{ uri: profile.profile_pic }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.initials}>
              {profile.first_name?.[0]?.toUpperCase() || 
               profile.username?.[0]?.toUpperCase() || '?'}
            </Text>
          </View>
        )}
        {isEditing && (
          <TouchableOpacity 
            style={styles.editPhotoButton}
            onPress={pickImage}
            disabled={loading}
          >
            <MaterialIcons name="edit" size={20} color="white" />
          </TouchableOpacity>
        )}
      </View>

      {isEditing ? (
        <>
          {/* Edit Form */}
          <TextInput
            style={styles.input}
            value={formData.firstName}
            onChangeText={(text) => handleChange('firstName', text)}
            placeholder="First Name"
            editable={!loading}
          />
          
          <TextInput
            style={styles.input}
            value={formData.lastName}
            onChangeText={(text) => handleChange('lastName', text)}
            placeholder="Last Name"
            editable={!loading}
          />
          
          <TextInput
            style={styles.input}
            value={formData.address}
            onChangeText={(text) => handleChange('address', text)}
            placeholder="Address"
            editable={!loading}
          />
          
          <TextInput
            style={styles.input}
            value={formData.phoneNumber}
            onChangeText={(text) => handleChange('phoneNumber', text)}
            placeholder="Phone Number"
            keyboardType="phone-pad"
            editable={!loading}
          />
          
          {/* Birthday Field - Display Only */}
          <View style={[styles.dateInput, styles.disabledField]}>
            <Text style={[styles.dateText, styles.disabledText]}>
              {formData.birthDate ? formData.birthDate.toLocaleDateString() : 'No birth date set'}
            </Text>
            <MaterialIcons name="calendar-today" size={20} color="#999" />
          </View>
          <Text style={styles.disabledNote}>
            * Birth date cannot be changed
          </Text>
          
          {showDatePicker && (
            <DateTimePicker
              value={formData.birthDate || new Date()}
              mode="date"
              display="default"
              onChange={handleDateChange}
              maximumDate={new Date()}
            />
          )}
          
          <TextInput
            style={styles.input}
            value={formData.currentPassword}
            onChangeText={(text) => handleChange('currentPassword', text)}
            placeholder="Current Password (leave blank to keep)"
            secureTextEntry
            editable={!loading}
          />
          
          <TextInput
            style={styles.input}
            value={formData.newPassword}
            onChangeText={(text) => handleChange('newPassword', text)}
            placeholder="New Password (leave blank to keep)"
            secureTextEntry
            editable={!loading}
          />
          
          <TextInput
            style={styles.input}
            value={formData.confirmPassword}
            onChangeText={(text) => handleChange('confirmPassword', text)}
            placeholder="Confirm New Password"
            secureTextEntry
            editable={!loading}
          />
          
          <TouchableOpacity 
            style={[styles.button, styles.saveButton]}
            onPress={handleUpdateProfile}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Save Changes</Text>
            )}
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.button, styles.cancelButton]}
            onPress={() => {
              // Check if there are any changes before canceling
              const hasChanges = 
                formData.firstName !== (profile.first_name || '') ||
                formData.lastName !== (profile.last_name || '') ||
                formData.address !== (profile.address || '') ||
                formData.phoneNumber !== (profile.phone_number || '') ||
                formData.currentPassword || formData.newPassword || formData.confirmPassword;
              
              if (hasChanges) {
                Alert.alert(
                  'Discard Changes',
                  'Are you sure you want to discard your changes?',
                  [
                    { text: 'Keep Editing', style: 'cancel' },
                    { 
                      text: 'Discard', 
                      style: 'destructive',
                      onPress: () => {
                        // Reset form to original values
                        setFormData({
                          firstName: profile.first_name || '',
                          lastName: profile.last_name || '',
                          address: profile.address || '',
                          phoneNumber: profile.phone_number || '',
                          birthDate: profile.birth_date ? new Date(profile.birth_date) : null,
                          currentPassword: '',
                          newPassword: '',
                          confirmPassword: ''
                        });
                        setIsEditing(false);
                      }
                    }
                  ]
                );
              } else {
                setIsEditing(false);
              }
            }}
            disabled={loading}
          >
            <Text style={styles.buttonText}>Cancel</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          {/* View Mode */}
          <Text style={styles.name}>
            {profile.first_name} {profile.last_name}
          </Text>
          <Text style={styles.username}>@{profile.username}</Text>
          
          <View style={styles.infoContainer}>
            <View style={styles.infoItem}>
              <MaterialIcons name="email" size={24} color="#06923E" />
              <Text style={styles.infoText}>{profile.email}</Text>
            </View>
            
            {profile.address && (
              <View style={styles.infoItem}>
                <MaterialIcons name="location-on" size={24} color="#06923E" />
                <Text style={styles.infoText}>{profile.address}</Text>
              </View>
            )}
            
            {profile.phone_number && (
              <View style={styles.infoItem}>
                <MaterialIcons name="phone" size={24} color="#06923E" />
                <Text style={styles.infoText}>{profile.phone_number}</Text>
              </View>
            )}
            
            {profile.birth_date && (
              <View style={styles.infoItem}>
                <MaterialIcons name="cake" size={24} color="#06923E" />
                <Text style={styles.infoText}>
                  {new Date(profile.birth_date).toLocaleDateString()}
                </Text>
              </View>
            )}
          </View>
          
          <TouchableOpacity 
            style={[styles.button, styles.editButton]}
            onPress={() => setIsEditing(true)}
          >
            <Text style={styles.buttonText}>Edit Profile</Text>
          </TouchableOpacity>
        </>
      )}
      
      <TouchableOpacity 
        style={[styles.button, styles.logoutButton]}
        onPress={handleLogout}
      >
        <Text style={styles.buttonText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 20,
    position: 'relative',
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginVertical: 15,
    marginTop: 100,
  },
  avatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#e1e1e1',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 15,
  },
  initials: {
    fontSize: 48,
    color: '#666',
    fontWeight: 'bold',
  },
  editPhotoButton: {
    position: 'absolute',
    bottom: 10,
    right: 100,
    backgroundColor: '#06923E',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
    color: '#333',
  },
  username: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  infoContainer: {
    marginBottom: 20,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  infoText: {
    marginLeft: 10,
    fontSize: 16,
    color: '#444',
    flexShrink: 1,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 15,
    backgroundColor: '#fff',
  },
  dateInput: {
    height: 50,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 5,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  disabledField: {
    backgroundColor: '#f5f5f5',
    borderColor: '#e0e0e0',
  },
  dateText: {
    fontSize: 16,
    color: '#333',
  },
  disabledText: {
    color: '#999',
  },
  disabledNote: {
    fontSize: 12,
    color: '#999',
    marginBottom: 15,
    fontStyle: 'italic',
  },
  button: {
    height: 50,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  editButton: {
    backgroundColor: '#06923E',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
  },
  cancelButton: {
    backgroundColor: '#f44336',
  },
  logoutButton: {
    backgroundColor: '#ff4444',
    marginTop: 10,
  },
  retryButton: {
    backgroundColor: '#91e5aa',
    marginTop: 20,
    paddingHorizontal: 30,
  },
});

export default ProfileScreen;