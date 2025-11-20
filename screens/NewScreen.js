import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { BASE_URL } from '../constant';
import { useFocusEffect } from '@react-navigation/native';

const NewScreen = ({ route }) => {
  const { user } = route.params;
  const [points, setPoints] = useState(0);
  const [claimHistory, setClaimHistory] = useState([]);

  useFocusEffect(
    useCallback(() => {
      const getDashboardData = async () => {
        try {
          // Get points from existing endpoint
          const pointsRes = await fetch(`${BASE_URL}/api/get-points/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.id }),
          });
          
          if (!pointsRes.ok) {
            throw new Error('Failed to fetch points');
          }
          
          const pointsData = await pointsRes.json();
          if (pointsData.success) {
            setPoints(pointsData.points);
          }

          // Get claim history to calculate stats
          const historyRes = await fetch(`${BASE_URL}/api/claim-history/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.id }),
          });

          if (historyRes.ok) {
            const historyData = await historyRes.json();
            if (historyData.success) {
              setClaimHistory(historyData.history || []);
            }
          }

        } catch (err) {
          console.error("Dashboard error:", err.message);
        }
      };

      getDashboardData();
    }, [user.id])
  );

  // Calculate stats from claim history
  const totalClaims = claimHistory.length;
  const approvedClaims = claimHistory.filter(claim => claim.status === 'approved').length;
  const pendingClaims = claimHistory.filter(claim => claim.status === 'pending').length;

  // Get most claimed reward
  const rewardCounts = {};
  claimHistory.forEach(claim => {
    if (claim.reward_name) {
      rewardCounts[claim.reward_name] = (rewardCounts[claim.reward_name] || 0) + 1;
    }
  });
  
  const favoriteReward = Object.keys(rewardCounts).reduce((a, b) => 
    rewardCounts[a] > rewardCounts[b] ? a : b, null
  );

  const getMotivationalMessage = () => {
    if (points >= 1000) return "Amazing! You're a points superstar! 🌟";
    if (points >= 500) return "Great job! You're building up nicely! 💪";
    if (points >= 100) return "Good start! Keep going! 🚀";
    return "Welcome! Start earning points today! 🎯";
  };

  return (
    <View style={styles.container}>
      <Text style={styles.welcomeText}>Welcome back, {user.username || 'User'}! 👋</Text>
      
      <ScrollView style={styles.scrollContainer}>
        {/* Points Summary Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Your Points Balance</Text>
          <Text style={styles.pointsValue}>{points}</Text>
          <Text style={styles.cardSubtitle}>Available to redeem</Text>
          <Text style={styles.motivationText}>{getMotivationalMessage()}</Text>
        </View>

        {/* Stats Overview */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{totalClaims}</Text>
            <Text style={styles.statLabel}>Total Claims</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{approvedClaims}</Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{pendingClaims}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
        </View>

        {/* Success Rate Card */}
        {totalClaims > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Your Claim Success</Text>
            <View style={styles.successRateContainer}>
              <Text style={styles.successRate}>
                {Math.round((approvedClaims / totalClaims) * 100)}%
              </Text>
              <Text style={styles.successLabel}>Approval Rate</Text>
            </View>
            <Text style={styles.successDescription}>
              {approvedClaims} out of {totalClaims} claims approved
            </Text>
          </View>
        )}

        {/* Recent Activity */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Recent Activity</Text>
          <Text style={styles.activityText}>
            🎉 You've earned {points} points so far!
          </Text>
          {favoriteReward && (
            <Text style={styles.activityText}>
              ⭐ Your most claimed reward: {favoriteReward}
            </Text>
          )}
          {pendingClaims > 0 && (
            <Text style={styles.activityText}>
              ⏳ You have {pendingClaims} pending claim(s)
            </Text>
          )}
          <Text style={styles.activityText}>
            💫 Keep participating to earn more points!
          </Text>
        </View>

        {/* Quick Tips */}
        <View style={[styles.card, styles.tipsCard]}>
          <Text style={styles.cardTitle}>💡 Quick Tips</Text>
          <Text style={styles.tipText}>• Check rewards regularly for new items</Text>
          <Text style={styles.tipText}>• Claim rewards before they run out</Text>
          <Text style={styles.tipText}>• Points never expire</Text>
          <Text style={styles.tipText}>• Track your claim status in History</Text>
        </View>

        {/* Empty State for New Users */}
        {totalClaims === 0 && (
          <View style={[styles.card, styles.emptyCard]}>
            <Text style={styles.cardTitle}>🚀 Get Started!</Text>
            <Text style={styles.emptyText}>
              You haven't made any claims yet. Browse the rewards section 
              and redeem your points for exciting items!
            </Text>
            <Text style={styles.emptySubtext}>
              Your {points} points are waiting to be used! 🎁
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f4ff',
    paddingTop: 60,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginVertical: 20,
    marginHorizontal: 20,
  },
  scrollContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  card: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  pointsValue: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#91e5aa',
    textAlign: 'center',
    marginVertical: 10,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 10,
  },
  motivationText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 5,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statItem: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 5,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#91e5aa',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
    textAlign: 'center',
  },
  successRateContainer: {
    alignItems: 'center',
    marginVertical: 10,
  },
  successRate: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#28a745',
  },
  successLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  successDescription: {
    fontSize: 14,
    color: '#555',
    textAlign: 'center',
    marginTop: 10,
  },
  activityText: {
    fontSize: 14,
    color: '#555',
    marginBottom: 8,
    lineHeight: 20,
  },
  tipsCard: {
    backgroundColor: '#e3f2fd',
    borderLeftWidth: 4,
    borderLeftColor: '#2196f3',
  },
  tipText: {
    fontSize: 14,
    color: '#555',
    marginBottom: 6,
    lineHeight: 20,
  },
  emptyCard: {
    backgroundColor: '#fff3cd',
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
  },
  emptyText: {
    fontSize: 14,
    color: '#856404',
    marginBottom: 8,
    lineHeight: 20,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 13,
    color: '#856404',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default NewScreen;