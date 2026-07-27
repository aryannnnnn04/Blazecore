import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Share,
  Platform,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Button } from 'react-native-paper';
import { Colors } from '../constants/theme';
import { downloadPdf } from '../util/pdf';
import { FadeInView } from '../components/Animate';

interface Material {
  quantity: number;
  unit: string;
  rate: number;
  cost: number;
  [key: string]: any;
}

interface ProjectData {
  name: string;
  estimatedCost: number;
  materials: Record<string, Material>;
  parameters: {
    length: number;
    width: number;
    height: number;
  };
}

export default function PDFExportScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [loading, setLoading] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [projectData, setProjectData] = useState<ProjectData | null>(null);

  useEffect(() => {
    // Parse URL parameters
    if (params.projectName && params.estimatedCost) {
      const materials = params.materials ? JSON.parse(String(params.materials)) : {};
      const parameters = params.parameters ? JSON.parse(String(params.parameters)) : {};
      
      setProjectData({
        name: String(params.projectName),
        estimatedCost: parseFloat(String(params.estimatedCost)),
        materials: materials,
        parameters: parameters
      });
    }
  }, [params]);

  const handleGeneratePDF = async () => {
    if (!projectData) {
      Alert.alert('Error', 'Project data not available');
      return;
    }

    setLoading(true);
    try {
      const safeName = projectData.name.replace(/[^a-zA-Z0-9 _-]/g, '').trim() || 'Project_Estimate';
      await downloadPdf(
        'https://blazecore-api.vercel.app/generate_pdf',
        {
          project_name: projectData.name,
          dimensions: {
            length: projectData.parameters?.length || 0,
            width: projectData.parameters?.width || 0,
            height: projectData.parameters?.height || 0,
          },
          materials: projectData.materials,
          total_cost: projectData.estimatedCost,
          summary: {
            total_cost: projectData.estimatedCost,
            area_sqft: (projectData.parameters?.length || 0) * (projectData.parameters?.width || 0),
            cost_per_sqft: (projectData.estimatedCost / ((projectData.parameters?.length || 1) * (projectData.parameters?.width || 1)))
          }
        },
        `${safeName}_Estimate.pdf`
      );

      Alert.alert('Success', 'PDF downloaded successfully!', [
        {
          text: 'Share',
          onPress: () => handleShareProject(),
        },
        {
          text: 'OK',
          onPress: () => {},
        },
      ]);
      if (Platform.OS === 'web') {
        window.alert('PDF downloaded successfully!');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to generate PDF: ' + String(error));
      if (Platform.OS === 'web') {
        window.alert('Failed to generate PDF: ' + String(error));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleShareProject = async () => {
    if (!projectData) return;
    
    setShareLoading(true);
    try {
      await Share.share({
        message: `Check out this construction estimate:\n\n${projectData.name}\nTotal Cost: Rs ${projectData.estimatedCost.toLocaleString('en-IN')}\n\nGenerated from BlazeCore Cost Estimator`,
        title: 'Construction Estimate',
      });
    } catch {
      Alert.alert('Error', 'Failed to share project');
    } finally {
      setShareLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {!projectData ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={Colors.accent} />
          <Text style={styles.loaderText}>Loading project data...</Text>
        </View>
      ) : (
        <>
          {/* Header */}
          <FadeInView distance={8}>
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <MaterialCommunityIcons name="chevron-left" size={28} color={Colors.textSecondary} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Project Details</Text>
            <View style={{ width: 28 }} />
          </View>
          </FadeInView>

          {/* Project Preview */}
          <FadeInView delay={100}>
          <View style={styles.previewSection}>
            <View style={styles.previewCard}>
              <View style={styles.previewHeader}>
                <MaterialCommunityIcons name="file-pdf-box" size={48} color={Colors.accent} />
                <View style={styles.previewInfo}>
                  <Text style={styles.previewTitle}>{projectData.name}</Text>
                  <Text style={styles.previewDate}>Generated: {new Date().toLocaleDateString()}</Text>
                </View>
              </View>

              <View style={styles.previewDivider} />

              {/* Project Details */}
              <View style={styles.detailsGrid}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Dimensions</Text>
                  <Text style={styles.detailValue}>
                    {projectData.parameters?.length} × {projectData.parameters?.width} × {projectData.parameters?.height} ft
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Floor Area</Text>
                  <Text style={styles.detailValue}>
                    {((projectData.parameters?.length || 0) * (projectData.parameters?.width || 0)).toLocaleString()} sq.ft
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Total Cost</Text>
                  <Text style={styles.detailValueLarge}>
                    Rs {projectData.estimatedCost.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </Text>
                </View>
              </View>
            </View>
          </View>
          </FadeInView>

          {/* Materials Breakdown */}
          {Object.keys(projectData.materials).length > 0 && (
            <View style={styles.materialsSection}>
              <FadeInView delay={180}>
                <Text style={styles.sectionTitle}>Materials Breakdown</Text>
              </FadeInView>
              {Object.entries(projectData.materials).map(([key, material], index) => (
                <FadeInView key={index} delay={220 + Math.min(index, 8) * 60} distance={10}>
                <View style={styles.materialItem}>
                  <View style={styles.materialIcon}>
                    <MaterialCommunityIcons name="package-variant" size={20} color={Colors.accent} />
                  </View>
                  <View style={styles.materialDetails}>
                    <Text style={styles.materialName}>{key}</Text>
                    <Text style={styles.materialQuantity}>{material.quantity} {material.unit}</Text>
                  </View>
                  <View style={styles.materialCost}>
                    <Text style={styles.materialRate}>Rs {material.rate?.toLocaleString() || 'N/A'}</Text>
                    <Text style={styles.materialCostValue}>Rs {material.cost?.toLocaleString() || 'N/A'}</Text>
                  </View>
                </View>
                </FadeInView>
              ))}
            </View>
          )}

          {/* Action Buttons */}
          <FadeInView delay={300}>
          <View style={styles.buttonSection}>
            <Button
              mode="contained"
              onPress={handleGeneratePDF}
              loading={loading}
              disabled={loading}
              style={styles.generateButton}
              contentStyle={styles.buttonContent}
              labelStyle={styles.buttonLabel}
            >
              {loading ? 'Generating PDF...' : 'Generate & Download PDF'}
            </Button>

            <Button
              mode="outlined"
              onPress={handleShareProject}
              loading={shareLoading}
              disabled={shareLoading}
              style={styles.shareButtonOutlined}
              contentStyle={styles.buttonContent}
              labelStyle={styles.shareButtonLabel}
            >
              {shareLoading ? 'Sharing...' : 'Share Project'}
            </Button>
          </View>
          </FadeInView>

          <View style={{ height: 30 }} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 100,
  },
  loaderText: {
    color: Colors.textSecondary,
    fontSize: 14,
    marginTop: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 52,
    paddingBottom: 16,
    backgroundColor: Colors.bgCard,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.bgSecondary,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  previewSection: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
  },
  previewCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 3,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  previewInfo: {
    flex: 1,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  previewDate: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  previewDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 16,
  },
  detailsGrid: {
    gap: 12,
  },
  detailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  detailLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  detailValueLarge: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.accent,
  },
  materialsSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 12,
  },
  materialItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 8,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  materialIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.accentLight + '40',
    justifyContent: 'center',
    alignItems: 'center',
  },
  materialDetails: {
    flex: 1,
  },
  materialName: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  materialQuantity: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  materialCost: {
    alignItems: 'flex-end',
  },
  materialRate: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  materialCostValue: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.accent,
    marginTop: 2,
  },
  buttonSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  generateButton: {
    backgroundColor: Colors.accent,
    borderRadius: 10,
  },
  buttonContent: {
    height: 48,
  },
  buttonLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  shareButtonOutlined: {
    borderColor: Colors.accent,
    borderWidth: 1,
  },
  shareButtonLabel: {
    color: Colors.accent,
  },
});
