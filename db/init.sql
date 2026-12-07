CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE tenants(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text NOT NULL);
CREATE TABLE users(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),tenant_id uuid NOT NULL REFERENCES tenants(id),email text UNIQUE NOT NULL,password_hash text NOT NULL,role text NOT NULL CHECK(role IN ('ADMIN','MEMBER','REVIEWER')));
CREATE TABLE audit(id bigserial PRIMARY KEY,tenant_id uuid NOT NULL REFERENCES tenants(id),actor_id uuid NOT NULL REFERENCES users(id),action text NOT NULL,details jsonb NOT NULL DEFAULT '{}',created_at timestamptz DEFAULT now());
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TABLE vehicles(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),tenant_id uuid NOT NULL REFERENCES tenants(id),label text NOT NULL,driver_id uuid REFERENCES users(id),UNIQUE(tenant_id,id),UNIQUE(tenant_id,label));
CREATE TABLE deliveries(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),tenant_id uuid NOT NULL REFERENCES tenants(id),vehicle_id uuid NOT NULL,description text NOT NULL,status text NOT NULL DEFAULT 'ASSIGNED' CHECK(status IN ('ASSIGNED','IN_TRANSIT','DELIVERED')),created_at timestamptz DEFAULT now(),FOREIGN KEY(tenant_id,vehicle_id) REFERENCES vehicles(tenant_id,id));
CREATE TABLE locations(id bigserial PRIMARY KEY,tenant_id uuid NOT NULL,vehicle_id uuid NOT NULL,event_id uuid NOT NULL,point geography(Point,4326) NOT NULL,recorded_at timestamptz NOT NULL,received_at timestamptz DEFAULT now(),FOREIGN KEY(tenant_id,vehicle_id) REFERENCES vehicles(tenant_id,id),UNIQUE(tenant_id,event_id));
CREATE INDEX ON locations USING gist(point);CREATE INDEX ON locations(tenant_id,vehicle_id,recorded_at DESC,id DESC);
