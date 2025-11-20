import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
} from 'react-native';
import { BASE_URL } from '../constant';
import { useFocusEffect } from '@react-navigation/native';

const ClaimHistoryScreen = ({ route }) => {
  const { user } = route.params;
  const [claimHistory, setClaimHistory] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  // 🧩 Fetch claim history from Django
  const fetchClaimHistory = async () => {
    try {
      setRefreshing(true);
      const response = await fetch(`${BASE_URL}/api/claim-history/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id }),
      });

      const data = await response.json();
      console.log('✅ Claim History Response:', JSON.stringify(data, null, 2));

      if (data.success) {
        setClaimHistory(data.history || []);
      } else {
        Alert.alert('Error', data.message || 'Failed to fetch claim history.');
      }
    } catch (error) {
      console.error('❌ Error fetching claim history:', error);
      Alert.alert('Error', 'Something went wrong while fetching claim history.');
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchClaimHistory();
    }, [])
  );

  // 🎨 Status Color and Text
  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#FFA500';
      case 'approved': return '#28A745';
      case 'rejected': return '#DC3545';
      default: return '#6C757D';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'approved': return 'Approved';
      case 'rejected': return 'Rejected';
      default: return status;
    }
  };

  // 🕒 SIMPLIFIED Date format - More reliable
  const formatDate = (dateString) => {
    if (!dateString) return '—';
    
    try {
      // Handle both ISO format and other date formats
      const date = new Date(dateString);
      
      if (isNaN(date)) {
        console.log('Invalid date:', dateString);
        return '—';
      }
      
      return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Manila',
      });
    } catch (error) {
      console.log('Date formatting error:', error, 'for date:', dateString);
      return '—';
    }
  };

  const formatSimpleDate = (dateString) => {
    if (!dateString) return '—';
    
    try {
      const date = new Date(dateString);
      if (isNaN(date)) {
        console.log('Invalid simple date:', dateString);
        return '—';
      }

      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'Asia/Manila',
      });
    } catch (error) {
      console.log('Simple date formatting error:', error, 'for date:', dateString);
      return '—';
    }
  };

  // 🔔 Expiration logic
  const isClaimExpired = (claimByDate) => {
    if (!claimByDate) return false;

    // Current Manila time
    const now = new Date();
    const manilaOffset = 8 * 60;
    const localOffset = now.getTimezoneOffset();
    const manilaNow = new Date(now.getTime() + (localOffset + manilaOffset) * 60000);

    // Parse the claim date and set expiration to the end of that day (23:59:59)
    const claimDate = new Date(claimByDate);
    claimDate.setHours(23, 59, 59, 999);

    // Expire ONLY if we're past midnight of the next day
    return manilaNow > claimDate;
  };

  const getDaysRemaining = (claimByDate) => {
    if (!claimByDate) return null;
    const now = new Date();
    const manilaOffset = 8 * 60;
    const localOffset = now.getTimezoneOffset();
    const manilaNow = new Date(now.getTime() + (localOffset + manilaOffset) * 60000);

    const today = new Date(manilaNow.getFullYear(), manilaNow.getMonth(), manilaNow.getDate());
    const claimDate = new Date(claimByDate);
    const claimDay = new Date(claimDate.getFullYear(), claimDate.getMonth(), claimDate.getDate());

    const diffTime = claimDay - today;
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return daysRemaining;
  };

  const renderClaimItem = ({ item }) => {
    const daysRemaining = getDaysRemaining(item.claim_by_date);
    const expired = isClaimExpired(item.claim_by_date);

    // Debug the dates to see what's coming from the backend
    console.log('🔍 Item dates:', {
      id: item.id,
      requested_at: item.requested_at,
      processed_at: item.processed_at,
      claim_by_date: item.claim_by_date,
      formatted_requested: formatDate(item.requested_at),
      formatted_processed: formatDate(item.processed_at),
    });

    return (
      <View style={styles.claimItem}>
        <View style={styles.claimHeader}>
          <View style={styles.rewardInfo}>
            <Text style={styles.rewardName}>{item.reward_name}</Text>
            <Text style={styles.uniqueId}>
              ID: {item.unique_id || `CR${item.id.toString().padStart(6, '0')}`}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
            <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
          </View>
        </View>

        <View style={styles.claimDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Points Required:</Text>
            <Text style={styles.detailValue}>{item.reward_cost}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Requested:</Text>
            <Text style={styles.detailValue}>
              {item.requested_at ? formatDate(item.requested_at) : '—'}
            </Text>
          </View>

          {item.processed_at && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Processed:</Text>
              <Text style={styles.detailValue}>
                {formatDate(item.processed_at)}
              </Text>
            </View>
          )}

          {item.status === 'approved' && item.claim_by_date && (
            <View style={[styles.claimDateContainer, expired ? styles.expiredClaim : styles.activeClaim]}>
              <View style={styles.claimDateHeader}>
                <Text style={styles.claimDateLabel}>
                  {expired ? '⏰ Claim Expired' : '📅 Claim By'}
                </Text>
                {!expired && daysRemaining !== null && (
                  <Text style={styles.daysRemaining}>
                    {daysRemaining > 0 ? `${daysRemaining} days left` : 'Last day!'}
                  </Text>
                )}
              </View>
              <Text style={[styles.claimDateValue, expired && styles.expiredText]}>
                {formatSimpleDate(item.claim_by_date)}
              </Text>
              {expired && (
                <Text style={styles.expiredMessage}>
                  Please contact support if you need assistance.
                </Text>
              )}
            </View>
          )}

          {item.reason && (
            <View style={styles.reasonContainer}>
              <Text style={styles.reasonLabel}>Reason:</Text>
              <Text style={styles.reasonText}>{item.reason}</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>📋</Text>
      <Text style={styles.emptyText}>No Claim History</Text>
      <Text style={styles.emptySubtext}>
        Your reward claims will appear here once you make a request.
      </Text>
    </View>
  );

  const renderLoadingState = () => (
    <View style={styles.loadingContainer}>
      <Text style={styles.loadingText}>Loading your claim history...</Text>
    </View>
  );

  if (loading) return renderLoadingState();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Claim History</Text>
        <Text style={styles.subtitle}>
          Track your reward requests and their status.
        </Text>
      </View>

      <FlatList
        data={claimHistory}
        renderItem={renderClaimItem}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={fetchClaimHistory}
            colors={['#2C5530']}
            tintColor={'#2C5530'}
          />
        }
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={
          claimHistory.length === 0
            ? styles.emptyContainer
            : styles.listContainer
        }
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    paddingHorizontal: 16,
    paddingTop: 60,
  },
  header: { marginBottom: 24, alignItems: 'center' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#2C5530', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#6C757D', textAlign: 'center' },
  listContainer: { paddingBottom: 20 },
  emptyContainer: { flex: 1, justifyContent: 'center' },
  claimItem: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  claimHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  rewardInfo: { flex: 1, marginRight: 12 },
  rewardName: { fontSize: 18, fontWeight: 'bold', color: '#2C5530', marginBottom: 4 },
  uniqueId: {
    fontSize: 12,
    color: '#2C5530',
    fontWeight: 'bold',
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    minWidth: 80,
    alignItems: 'center',
  },
  statusText: { color: 'white', fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase' },
  claimDetails: { borderTopWidth: 1, borderTopColor: '#E9ECEF', paddingTop: 12 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  detailLabel: { fontSize: 14, color: '#6C757D', fontWeight: '500' },
  detailValue: { fontSize: 14, color: '#495057', fontWeight: '600' },
  claimDateContainer: { marginTop: 12, padding: 12, borderRadius: 8, borderLeftWidth: 4 },
  activeClaim: { backgroundColor: '#F0F9FF', borderLeftColor: '#0EA5E9' },
  expiredClaim: { backgroundColor: '#FEF2F2', borderLeftColor: '#EF4444' },
  claimDateHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  claimDateLabel: { fontSize: 14, fontWeight: 'bold', color: '#374151' },
  daysRemaining: { fontSize: 12, fontWeight: '600', color: '#059669' },
  claimDateValue: { fontSize: 15, fontWeight: '600', color: '#1F2937' },
  expiredText: { color: '#DC2626', textDecorationLine: 'line-through' },
  expiredMessage: { fontSize: 12, color: '#DC2626', fontStyle: 'italic', marginTop: 4 },
  reasonContainer: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#FFF5F5',
    borderRadius: 6,
    borderLeftWidth: 4,
    borderLeftColor: '#DC3545',
  },
  reasonLabel: { fontSize: 14, color: '#DC3545', fontWeight: 'bold', marginBottom: 4 },
  reasonText: { fontSize: 14, color: '#721C24', fontStyle: 'italic' },
  separator: { height: 12 },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyIcon: { fontSize: 64, marginBottom: 16 },
  emptyText: { fontSize: 20, fontWeight: 'bold', color: '#6C757D', marginBottom: 8, textAlign: 'center' },
  emptySubtext: { fontSize: 14, color: '#ADB5BD', textAlign: 'center', lineHeight: 20 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8F9FA' },
  loadingText: { fontSize: 16, color: '#6C757D' },
});

export default ClaimHistoryScreen;