import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Alert, Text, ActivityIndicator, Share } from 'react-native';
import { Button } from 'react-native-paper';
import StyledButton from '../components/StyledButton';
import SlideUpModal from '../components/SlideUpModal';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Colors } from '../../constants/theme';
import { FadeInView, PressableScale } from '../../components/Animate';

interface SavedProject {
  id: string;
  project_name: string;
  estimated_cost: number;
  estimate_parameters: {
    length: number;
    width: number;
    height: number;
  };
  materials?: Array<{ name: string; quantity: number; cost: number }>;
  created_at?: string;
}

const SavedProjectsScreen = () => {
  const router = useRouter();
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ total: 0, totalCost: 0, avgCost: 0 });
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);

  // Fetch projects when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchProjects();
    }, [])
  );

  const fetchProjects = async () => {
    setLoading(true);
    try {
      console.log('🔵 Fetching projects from https://blazecore-api.vercel.app/projects/default_user');
      const response = await fetch('https://blazecore-api.vercel.app/projects/default_user');
      
      console.log('🟡 Response status:', response.status);
      const data = await response.json();
      console.log('🟣 Projects data:', data);

      if (data.projects && Array.isArray(data.projects)) {
        setProjects(data.projects);
        const total = data.projects.length;
        const totalCost = data.projects.reduce((sum: number, p: SavedProject) => sum + p.estimated_cost, 0);
        setStats({ total, totalCost, avgCost: total > 0 ? totalCost / total : 0 });
        console.log('🟢 Loaded projects:', data.projects.length);
      } else {
        setProjects([]);
        setStats({ total: 0, totalCost: 0, avgCost: 0 });
      }
    } catch (error) {
      console.error('🔴 Error fetching projects:', error);
      setProjects([]);
      Alert.alert('Error', `Failed to load projects: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const projectId = deleteTarget.id;
    try {
      console.log('🔵 Deleting project:', projectId);
      const response = await fetch(`https://blazecore-api.vercel.app/projects/default_user/${projectId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        Alert.alert('Success', 'Project deleted successfully');
        fetchProjects(); // Refresh list
      } else {
        const data = await response.json();
        Alert.alert('Error', data.message || 'Failed to delete project');
      }
    } catch (error) {
      console.error('🔴 Error deleting project:', error);
      Alert.alert('Error', `Failed to delete project: ${error}`);
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleShareProject = async (project: SavedProject) => {
    try {
      await Share.share({
        message: `Check out this construction estimate from BlazeCore:\n\n${project.project_name}\nDimensions: ${project.estimate_parameters.length}m × ${project.estimate_parameters.width}m × ${project.estimate_parameters.height}m\nEstimated Cost: ₹${project.estimated_cost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
        title: 'Construction Estimate',
      });
    } catch {
      Alert.alert('Error', 'Failed to share project');
    }
  };

  const renderProjectCard = ({ item, index }: { item: SavedProject; index: number }) => {
    const floorArea = item.estimate_parameters.length * item.estimate_parameters.width;
    const isExpanded = expandedProjectId === item.id;
    
    const toggleExpand = () => {
      setExpandedProjectId(isExpanded ? null : item.id);
    };
    
    return (
      <FadeInView delay={Math.min(index, 6) * 70}>
      <PressableScale scaleTo={0.98} onPress={toggleExpand}>
        <View style={[styles.projectCard, isExpanded && styles.projectCardExpanded]}>
          <View style={styles.projectHeader}>
            <View style={styles.projectInfo}>
              <View style={[styles.projectIconContainer, { backgroundColor: Colors.accent }]}>
                <MaterialCommunityIcons name="home-city" size={24} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.projectName}>{item.project_name}</Text>
                <Text style={styles.projectDimensions}>
                  {item.estimate_parameters.length}m × {item.estimate_parameters.width}m × {item.estimate_parameters.height}m
                </Text>
                <Text style={styles.projectArea}>
                  Floor Area: {floorArea} sq.m
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => setDeleteTarget({ id: item.id, name: item.project_name })}
            >
              <MaterialCommunityIcons name="trash-can-outline" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Expandable Details Section */}
          {isExpanded && (
            <View style={styles.projectExpanded}>
              <View style={styles.expandedDetailRow}>
                <MaterialCommunityIcons name="calendar" size={16} color={Colors.textMuted} />
                <Text style={styles.expandedLabel}>Created:</Text>
                <Text style={styles.expandedValue}>{item.created_at ? new Date(item.created_at).toLocaleDateString() : 'N/A'}</Text>
              </View>
              <View style={styles.expandedDetailRow}>
                <MaterialCommunityIcons name="ruler" size={16} color={Colors.textMuted} />
                <Text style={styles.expandedLabel}>Dimensions:</Text>
                <Text style={styles.expandedValue}>
                  {item.estimate_parameters.length} × {item.estimate_parameters.width} × {item.estimate_parameters.height} m
                </Text>
              </View>
            </View>
          )}

          <View style={styles.projectDivider} />

          <View style={styles.projectFooter}>
            <View style={styles.costContainer}>
              <Text style={styles.costLabel}>Estimated Cost</Text>
              <Text style={styles.costValue}>
                ₹{item.estimated_cost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </Text>
            </View>
            <View style={styles.actionButtons}>
              <StyledButton style={styles.pdfButton} onPress={() => router.push({
                  pathname: '/project-details',
                  params: {
                    projectId: item.id,
                    projectName: item.project_name,
                    estimatedCost: item.estimated_cost,
                    materials: JSON.stringify(item.materials || []),
                    parameters: JSON.stringify(item.estimate_parameters)
                  }
                })}>
                <MaterialCommunityIcons name="file-pdf-box" size={18} color="#fff" />
                <Text style={styles.actionButtonText}>PDF</Text>
              </StyledButton>
              <StyledButton style={styles.shareButton} onPress={() => handleShareProject(item)}>
                <MaterialCommunityIcons name="share-variant" size={18} color="#fff" />
                <Text style={styles.actionButtonText}>Share</Text>
              </StyledButton>
            </View>
          </View>
        </View>
      </PressableScale>
      </FadeInView>
    );
  };

  const renderEmptyState = () => (
    <FadeInView>
    <View style={styles.emptyContainer}>
      <MaterialCommunityIcons name="folder-open-outline" size={64} color={Colors.textMuted} />
      <Text style={styles.emptyTitle}>No Saved Projects</Text>
      <Text style={styles.emptySubtitle}>
        Create a new estimate in the Cost Estimator to save projects
      </Text>
    </View>
    </FadeInView>
  );

  return (
    <View style={styles.container}>
      <FadeInView distance={8}>
      <View style={styles.headerSection}>
        <Text style={styles.headerEyebrow}>YOUR WORKSPACE</Text>
        <View style={styles.headerTitleContainer}>
          <View style={styles.headerIconChip}>
            <MaterialCommunityIcons name="folder-multiple-outline" size={24} color={Colors.accent} />
          </View>
          <Text style={styles.headerTitle}>Saved Projects</Text>
        </View>
        <Text style={styles.headerSubtitle}>
          View and manage all your construction estimates
        </Text>
      </View>
      </FadeInView>

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={Colors.accent} />
          <Text style={styles.loaderText}>Loading projects...</Text>
        </View>
      ) : projects.length === 0 ? (
        renderEmptyState()
      ) : (
        <View style={styles.contentContainer}>
          <FlatList
            data={projects}
            renderItem={renderProjectCard}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
            ListHeaderComponent={() => <View style={{ height: 8 }} />}
            ListFooterComponent={() => <View style={{ height: 8 }} />}
          />
          <Button
            mode="contained"
            onPress={fetchProjects}
            style={styles.refreshButton}
            contentStyle={styles.refreshButtonContent}
          >
            Refresh
          </Button>
        </View>
      )}

      {deleteTarget && (
        <SlideUpModal visible={!!deleteTarget} onDismiss={() => setDeleteTarget(null)}>
          <View style={{ padding: 16 }}>
            <Text style={{ color: Colors.textPrimary, fontSize: 18, fontWeight: '700' }}>Delete Project</Text>
            <Text style={{ color: Colors.textSecondary, marginTop: 8 }}>
              Are you sure you want to delete &quot;{deleteTarget.name}&quot;? This action cannot be undone.
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <StyledButton variant="secondary" onPress={() => setDeleteTarget(null)}>
                Cancel
              </StyledButton>
              <StyledButton onPress={confirmDelete} style={{ backgroundColor: Colors.error }}>
                Delete
              </StyledButton>
            </View>
          </View>
        </SlideUpModal>
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  headerSection: {
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 20,
    backgroundColor: Colors.bgCard,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 1.4,
    marginBottom: 8,
  },
  headerIconChip: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.accentLight + '40',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
  },
  projectCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 2,
    shadowColor: Colors.shadow,
    shadowOpacity: 1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  projectCardExpanded: {
    borderColor: Colors.accentLight,
    backgroundColor: Colors.bgCard,
  },
  projectExpanded: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    gap: 8,
  },
  expandedDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  expandedLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  expandedValue: {
    fontSize: 12,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginLeft: 'auto',
  },
  projectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  projectInfo: {
    flexDirection: 'row',
    gap: 12,
    flex: 1,
  },
  projectIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  projectName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  projectDimensions: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  projectArea: {
    fontSize: 12,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  deleteButton: {
    padding: 8,
  },
  projectDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 12,
  },
  projectFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  costContainer: {
    flex: 1,
  },
  costLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  costValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.accent,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: Colors.bgSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  viewButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
  refreshButton: {
    backgroundColor: Colors.accent,
    borderRadius: 8,
    marginTop: 12,
  },
  refreshButtonContent: {
    height: 40,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.bgCard,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 2,
    shadowColor: Colors.shadow,
    shadowOpacity: 1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.accent,
    marginTop: 6,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  pdfButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: Colors.info,
    gap: 4,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: Colors.accent,
    gap: 4,
  },
  actionButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
  },
});

export default SavedProjectsScreen;
