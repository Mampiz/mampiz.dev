/**
 * The reconcile step of webapp-operator, reduced to the fields the demo shows.
 * Same rules as internal/controller/webapp_controller.go: create or update each
 * child, and leave the replica count alone once an autoscaler owns it.
 */
export type Spec = { replicas: number; port: number; autoscaling: boolean };
export type Cluster = {
  deployment?: { replicas: number };
  service?: { port: number };
  hpa?: { min: number; max: number };
  pdb?: { minAvailable: number };
};
export type Kind = keyof Cluster;

export const HPA = { min: 2, max: 10 };
export const PDB = { minAvailable: 1 };

const names: Record<Kind, [string, string]> = {
  deployment: ["DeploymentReconciled", "Deployment shop-deployment"],
  service: ["ServiceReconciled", "Service shop-service"],
  hpa: ["HPAReconciled", "HorizontalPodAutoscaler shop-autoscaler"],
  pdb: ["PDBReconciled", "PodDisruptionBudget shop-pdb"],
};

/** Mutates the cluster towards the spec and returns the events it recorded. */
export function reconcile(spec: Spec, cluster: Cluster): string[] {
  const events: string[] = [];
  const record = (kind: Kind, op: string) => events.push(`${names[kind][0]}: ${names[kind][1]} ${op}`);

  if (!cluster.deployment) {
    cluster.deployment = { replicas: spec.autoscaling ? HPA.min : spec.replicas };
    record("deployment", "created");
  } else if (!spec.autoscaling && cluster.deployment.replicas !== spec.replicas) {
    cluster.deployment.replicas = spec.replicas;
    record("deployment", "updated");
  }

  if (!cluster.service) {
    cluster.service = { port: spec.port };
    record("service", "created");
  } else if (cluster.service.port !== spec.port) {
    cluster.service.port = spec.port;
    record("service", "updated");
  }

  if (spec.autoscaling) {
    if (!cluster.hpa) {
      cluster.hpa = { ...HPA };
      record("hpa", "created");
    } else if (cluster.hpa.min !== HPA.min || cluster.hpa.max !== HPA.max) {
      cluster.hpa = { ...HPA };
      record("hpa", "updated");
    }
  } else {
    delete cluster.hpa;
  }

  if (!cluster.pdb) {
    cluster.pdb = { ...PDB };
    record("pdb", "created");
  } else if (cluster.pdb.minAvailable !== PDB.minAvailable) {
    cluster.pdb = { ...PDB };
    record("pdb", "updated");
  }
  return events;
}
