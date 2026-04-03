import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  Alert,
  TextInput,
  StatusBar,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { useSafety } from '../context/SafetyContext';

export default function SOSContactsScreen() {
  const navigation = useNavigation();
  const { trustedContacts, inputContacts, setInputContacts, saveTrustedContact } = useSafety();
  const [isEditing, setIsEditing] = useState(false);

  const handleSave = async () => {
    await saveTrustedContact();
    setIsEditing(false);
  };

  const addContactInput = () => {
    if (inputContacts.length < 5) {
      setInputContacts([...inputContacts, '']);
    }
  };

  const updateContact = (val: string, index: number) => {
    const newContacts = [...inputContacts];
    newContacts[index] = val;
    setInputContacts(newContacts);
  };

  const removeContact = (index: number) => {
    const newContacts = inputContacts.filter((_, i) => i !== index);
    setInputContacts(newContacts);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" size={24} color="#0D1B6E" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Sentinel Contacts</Text>
        <TouchableOpacity onPress={() => setIsEditing(!isEditing)}>
          <Text style={styles.headerAction}>
            {isEditing ? 'Cancel' : 'Edit'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.infoBox}>
          <Icon name="shield-checkmark" size={40} color="#1976D2" />
          <Text style={styles.infoTitle}>Emergency Guardians</Text>
          <Text style={styles.infoDesc}>
            These contacts will receive your real-time location via background SMS if an SOS is triggered. You can add up to 5 contacts.
          </Text>
        </View>

        {!isEditing ? (
          <View style={{ gap: 12 }}>
            {trustedContacts.length === 0 ? (
              <View style={styles.contactCard}>
                <Text style={[styles.contactValue, { fontSize: 14, color: '#999' }]}>No contacts configured</Text>
                <TouchableOpacity 
                   style={styles.setupBtn}
                   onPress={() => setIsEditing(true)}
                 >
                   <Text style={styles.setupBtnText}>SET UP</Text>
                 </TouchableOpacity>
              </View>
            ) : (
              trustedContacts.map((contact, idx) => (
                <View key={`view-contact-${idx}`} style={styles.contactCard}>
                  <View style={styles.avatarCircle}>
                    <Icon name="person" size={24} color="#0D1B6E" />
                  </View>
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactLabel}>SENTINEL {idx + 1}</Text>
                    <Text style={styles.contactValue}>{contact}</Text>
                  </View>
                </View>
              ))
            )}
            {trustedContacts.length > 0 && (
              <TouchableOpacity 
                style={styles.saveBtn}
                onPress={() => setIsEditing(true)}
              >
                <Text style={styles.saveBtnText}>Manage Contacts</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.editCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.inputLabel}>Trusted Contacts (Max 5)</Text>
              {inputContacts.length < 5 && (
                <TouchableOpacity onPress={addContactInput}>
                  <Icon name="add-circle" size={24} color="#0D1B6E" />
                </TouchableOpacity>
              )}
            </View>

            {inputContacts.map((contact, index) => (
              <View key={`edit-contact-${index}`} style={styles.inputWrapper}>
                <Icon name="call-outline" size={20} color="#9E9E9E" />
                <TextInput
                  style={styles.input}
                  placeholder={`Contact ${index + 1} (10-digits)`}
                  keyboardType="phone-pad"
                  value={contact}
                  onChangeText={(val) => updateContact(val, index)}
                  maxLength={10}
                />
                {inputContacts.length > 1 && (
                  <TouchableOpacity onPress={() => removeContact(index)}>
                    <Icon name="close-circle" size={24} color="#FF4D4D" />
                  </TouchableOpacity>
                )}
              </View>
            ))}

            <TouchableOpacity 
              style={styles.saveBtn}
              onPress={handleSave}
            >
              <Text style={styles.saveBtnText}>Verify & Save All</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.safetyTips}>
          <Text style={styles.tipsTitle}>Safety Protocol</Text>
          <View style={styles.tipItem}>
            <Icon name="radio-outline" size={18} color="#43A047" />
            <Text style={styles.tipText}>Silent background alerts are sent to all guardians simultaneously.</Text>
          </View>
          <View style={styles.tipItem}>
            <Icon name="lock-closed-outline" size={18} color="#43A047" />
            <Text style={styles.tipText}>Location data is only shared with these specific numbers during SOS events.</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F6FA',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    elevation: 2,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0D1B6E',
  },
  headerAction: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1976D2',
  },
  content: {
    padding: 20,
  },
  infoBox: {
    alignItems: 'center',
    marginBottom: 30,
    paddingHorizontal: 10,
  },
  infoTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A2E',
    marginTop: 12,
  },
  infoDesc: {
    fontSize: 14,
    color: '#757575',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 20,
    elevation: 4,
    marginBottom: 20,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 20,
  },
  contactInfo: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9E9E9E',
    letterSpacing: 1,
  },
  contactValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0D1B6E',
    marginTop: 2,
  },
  setupBtn: {
    backgroundColor: '#1976D2',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  setupBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 12,
  },
  editCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 20,
    elevation: 4,
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 12,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F6FA',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 16,
    color: '#0D1B6E',
    fontWeight: '600',
    marginLeft: 10,
  },
  saveBtn: {
    backgroundColor: '#0D1B6E',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  safetyTips: {
    marginTop: 10,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0D1B6E',
    marginBottom: 12,
    marginLeft: 4,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
    paddingRight: 10,
  },
  tipText: {
    fontSize: 13,
    color: '#616161',
    lineHeight: 18,
  }
});
