-- MiTienda 360 | Laboratorio educativo. Ejecutar una vez en un proyecto NUEVO.
-- No usar datos reales. Crear usuarios de prueba en Authentication > Users.
begin;
create table public.profiles(
 id uuid primary key references auth.users(id) on delete cascade,
 nombre text not null check (length(trim(nombre)) between 1 and 80),
 rol text not null default 'cliente' check(rol in ('cliente','vendedor','administrador'))
);
create table public.categorias(id bigint generated always as identity primary key,nombre text unique not null);
create table public.productos(
 id bigint generated always as identity primary key,categoria_id bigint references public.categorias,
 nombre text not null, precio numeric(12,2) not null check(precio>=0),
 stock integer not null default 0 check(stock>=0), minimo integer not null default 3 check(minimo>=0),
 foto_url text, activo boolean not null default true
);
create table public.pedidos(
 id bigint generated always as identity primary key, cliente_id uuid not null references public.profiles(id),
 solicitud_id uuid not null, fecha timestamptz not null default now(),
 estado text not null default 'solicitado' check(estado in ('solicitado','en_espera','confirmado','entregado','cancelado')),
 unique(cliente_id,solicitud_id)
);
create table public.detalles(
 pedido_id bigint references public.pedidos(id) on delete cascade,
 producto_id bigint references public.productos(id),
 cantidad integer not null check(cantidad between 1 and 1000),
 precio_unitario numeric(12,2) not null check(precio_unitario>=0),
 primary key(pedido_id,producto_id)
);
create table public.movimientos(
 id bigint generated always as identity primary key,producto_id bigint not null references public.productos,
 pedido_id bigint references public.pedidos, cantidad integer not null check(cantidad<>0),
 motivo text not null, actor_id uuid not null references public.profiles, fecha timestamptz default now()
);
create table public.mensajes(
 id bigint generated always as identity primary key,pedido_id bigint not null references public.pedidos,
 autor_id uuid not null references public.profiles, texto text not null check(length(trim(texto)) between 1 and 1000),
 fecha timestamptz not null default now()
);
create table public.avisos(
 id bigint generated always as identity primary key, pedido_id bigint not null references public.pedidos,
 cliente_id uuid not null references public.profiles, texto text not null, fecha timestamptz default now()
);
create or replace function public.es_personal() returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.profiles where id=auth.uid() and rol in ('vendedor','administrador')); $$;
revoke all on function public.es_personal() from public,anon;
grant execute on function public.es_personal() to authenticated;
create or replace function public.es_admin() returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.profiles where id=auth.uid() and rol='administrador'); $$;
revoke all on function public.es_admin() from public,anon;
grant execute on function public.es_admin() to authenticated;
create or replace function public.crear_perfil() returns trigger language plpgsql security definer set search_path=''
as $$ begin insert into public.profiles(id,nombre) values(new.id,'Cliente'); return new; end; $$;
revoke all on function public.crear_perfil() from public,anon,authenticated;
create trigger perfil_nuevo after insert on auth.users for each row execute function public.crear_perfil();
insert into public.profiles(id,nombre) select id,'Cliente' from auth.users on conflict do nothing;
alter table public.profiles enable row level security;
alter table public.categorias enable row level security;
alter table public.productos enable row level security;
alter table public.pedidos enable row level security;
alter table public.detalles enable row level security;
alter table public.movimientos enable row level security;
alter table public.mensajes enable row level security;
alter table public.avisos enable row level security;
revoke all on public.profiles,public.categorias,public.productos,public.pedidos,public.detalles,public.movimientos,public.mensajes,public.avisos from anon,authenticated;
grant select on public.profiles,public.categorias,public.productos,public.pedidos,public.detalles,public.movimientos,public.mensajes,public.avisos to authenticated;
grant update(nombre) on public.profiles to authenticated;
grant insert(nombre) on public.categorias to authenticated;
grant insert(categoria_id,nombre,precio,minimo,foto_url,activo),update(categoria_id,nombre,precio,minimo,foto_url,activo) on public.productos to authenticated;
grant insert(pedido_id,autor_id,texto) on public.mensajes to authenticated;
grant usage,select on all sequences in schema public to authenticated;
create policy perfil_ver on public.profiles for select to authenticated using(id=auth.uid() or public.es_personal());
create policy perfil_nombre on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy categoria_ver on public.categorias for select to authenticated using(true);
create policy categoria_alta on public.categorias for insert to authenticated with check(public.es_admin());
create policy producto_ver on public.productos for select to authenticated using(activo or public.es_personal());
create policy producto_alta on public.productos for insert to authenticated with check(public.es_admin());
create policy producto_editar on public.productos for update to authenticated using(public.es_admin()) with check(public.es_admin());
create policy pedido_ver on public.pedidos for select to authenticated using(cliente_id=auth.uid() or public.es_personal());
create policy detalle_ver on public.detalles for select to authenticated using(exists(select 1 from public.pedidos p where p.id=pedido_id));
create policy movimiento_ver on public.movimientos for select to authenticated using(public.es_personal());
create policy mensaje_ver on public.mensajes for select to authenticated using(exists(select 1 from public.pedidos p where p.id=pedido_id));
create policy mensaje_alta on public.mensajes for insert to authenticated with check(autor_id=auth.uid() and exists(select 1 from public.pedidos p where p.id=pedido_id));
create policy aviso_ver on public.avisos for select to authenticated using(cliente_id=auth.uid() or public.es_personal());
-- Los precios se copian del servidor; nunca del carrito del cliente.
create function public.crear_pedido(p_solicitud uuid,p_items jsonb) returns bigint language plpgsql security definer set search_path='' as $$
declare pid bigint; it record; pr record; espera boolean:=false;
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and rol='cliente') then raise exception 'Sin permiso'; end if;
 if p_solicitud is null or jsonb_typeof(p_items) is distinct from 'array' then raise exception 'Solicitud inválida'; end if;
 if jsonb_array_length(p_items) not between 1 and 30 then raise exception 'Carrito vacío o demasiado grande'; end if;
 insert into public.pedidos(cliente_id,solicitud_id) values(auth.uid(),p_solicitud)
 on conflict(cliente_id,solicitud_id) do nothing returning id into pid;
 if pid is null then select id into pid from public.pedidos where cliente_id=auth.uid() and solicitud_id=p_solicitud; return pid; end if;
 for it in select * from jsonb_to_recordset(p_items) as x(producto_id bigint,cantidad integer) order by producto_id loop
   if it.cantidad is null or it.cantidad not between 1 and 1000 then raise exception 'Cantidad inválida'; end if;
   select * into pr from public.productos where id=it.producto_id and activo;
   if not found then raise exception 'Producto no disponible'; end if;
   insert into public.detalles values(pid,it.producto_id,it.cantidad,pr.precio);
   if pr.stock<it.cantidad then espera:=true; end if;
 end loop;
 if espera then update public.pedidos set estado='en_espera' where id=pid; end if;
 insert into public.avisos(pedido_id,cliente_id,texto) values(pid,auth.uid(),case when espera then 'Pedido en espera de existencias' else 'Pedido recibido, pendiente de confirmación' end);
 return pid;
end $$;
-- Confirmar una sola vez; bloquear filas en orden fijo para evitar sobreventa.
create function public.confirmar_pedido(p_pedido bigint) returns text language plpgsql security definer set search_path='' as $$
declare ped record; it record;
begin
 if not public.es_personal() then raise exception 'Sin permiso'; end if;
 select * into ped from public.pedidos where id=p_pedido for update;
 if not found then raise exception 'Pedido inexistente'; end if;
 if ped.estado not in ('solicitado','en_espera') then return ped.estado; end if;
 perform p.id from public.productos p join public.detalles d on p.id=d.producto_id where d.pedido_id=p_pedido order by p.id for update of p;
 if exists(select 1 from public.detalles d join public.productos p on p.id=d.producto_id where d.pedido_id=p_pedido and (p.stock<d.cantidad or not p.activo)) then
   update public.pedidos set estado='en_espera' where id=p_pedido;
   return 'en_espera';
 end if;
 for it in select * from public.detalles where pedido_id=p_pedido loop
   update public.productos set stock=stock-it.cantidad where id=it.producto_id;
   insert into public.movimientos(producto_id,pedido_id,cantidad,motivo,actor_id) values(it.producto_id,p_pedido,-it.cantidad,'Confirmación',auth.uid());
 end loop;
 update public.pedidos set estado='confirmado' where id=p_pedido;
 return 'confirmado';
end $$;
create function public.entrada_stock(p_producto bigint,p_cantidad integer) returns integer language plpgsql security definer set search_path='' as $$
declare total integer;
begin
 if not public.es_personal() then raise exception 'Sin permiso'; end if;
 if p_cantidad is null or p_cantidad not between 1 and 100000 then raise exception 'Cantidad inválida'; end if;
 update public.productos set stock=stock+p_cantidad where id=p_producto returning stock into total;
 if not found then raise exception 'Producto inexistente'; end if;
 insert into public.movimientos(producto_id,cantidad,motivo,actor_id) values(p_producto,p_cantidad,'Entrada',auth.uid());
 return total;
end $$;
create function public.cambiar_estado(p_pedido bigint,p_estado text) returns text language plpgsql security definer set search_path='' as $$
declare ped record;
begin
 if auth.uid() is null then raise exception 'Sin permiso'; end if;
 select * into ped from public.pedidos where id=p_pedido for update;
 if not found then raise exception 'Pedido inexistente'; end if;
 if p_estado='entregado' and ped.estado='confirmado' and public.es_personal() then null;
 elsif p_estado='cancelado' and ped.estado in ('solicitado','en_espera') and (ped.cliente_id=auth.uid() or public.es_personal()) then null;
 else raise exception 'Transición no permitida'; end if;
 update public.pedidos set estado=p_estado where id=p_pedido;
 return p_estado;
end $$;
create function public.notificar_estado() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.estado is distinct from old.estado then
 insert into public.avisos(pedido_id,cliente_id,texto) values(new.id,new.cliente_id,'Pedido '||new.id||': '||new.estado);
 end if; return new;
end $$;
create trigger aviso_estado after update of estado on public.pedidos for each row execute function public.notificar_estado();
revoke all on function public.notificar_estado() from public,anon,authenticated;
revoke all on function public.crear_pedido(uuid,jsonb),public.confirmar_pedido(bigint),public.entrada_stock(bigint,integer),public.cambiar_estado(bigint,text) from public,anon;
grant execute on function public.crear_pedido(uuid,jsonb),public.confirmar_pedido(bigint),public.entrada_stock(bigint,integer),public.cambiar_estado(bigint,text) to authenticated;
create function public.dashboard(p_desde timestamptz,p_hasta timestamptz) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not public.es_personal() then raise exception 'Sin permiso'; end if;
 if p_desde is null or p_hasta is null or p_desde>=p_hasta then raise exception 'Rango inválido'; end if;
 select jsonb_build_object(
 'ingresos',coalesce((select sum(d.cantidad*d.precio_unitario) from public.detalles d join public.pedidos p on p.id=d.pedido_id where p.estado='entregado' and p.fecha>=p_desde and p.fecha<p_hasta),0),
 'ventas',(select count(*) from public.pedidos p where p.estado='entregado' and p.fecha>=p_desde and p.fecha<p_hasta),
 'en_espera',(select count(*) from public.pedidos where estado='en_espera'),
 'stock_bajo',(select count(*) from public.productos where activo and stock<=minimo),
 'ranking',coalesce((select jsonb_agg(to_jsonb(r) order by r.unidades desc,r.producto_id) from (select d.producto_id,pr.nombre,sum(d.cantidad) unidades from public.detalles d join public.pedidos p on p.id=d.pedido_id join public.productos pr on pr.id=d.producto_id where p.estado='entregado' and p.fecha>=p_desde and p.fecha<p_hasta group by d.producto_id,pr.nombre order by unidades desc,d.producto_id limit 5) r),'[]'::jsonb)
 ) into result; return result;
end $$;
revoke all on function public.dashboard(timestamptz,timestamptz) from public,anon;
grant execute on function public.dashboard(timestamptz,timestamptz) to authenticated;
-- UUID para idempotencia, emitido antes de enviar pedido; reutilizar si hay error de red.
create function public.nueva_solicitud() returns uuid language sql set search_path='' as $$ select gen_random_uuid(); $$;
revoke all on function public.nueva_solicitud() from public,anon;
grant execute on function public.nueva_solicitud() to authenticated;
insert into public.categorias(nombre) values('Despensa'),('Aseo'),('Bebidas');
insert into public.productos(categoria_id,nombre,precio,stock,minimo) values(1,'Arroz 1 kg',4500,12,3),(1,'Pasta 500 g',3000,2,3),(2,'Jabón',3500,8,2),(3,'Agua 600 ml',1800,15,4);
commit;
-- Roles: en Table Editor > profiles, propietario del proyecto cambia rol de los
-- usuarios de prueba ya creados. Jamás permitir cambiar rol desde la app.
-- El panel SQL ejecuta con privilegios elevados; no demuestra que RLS funcione.
-- Validar desde sesiones reales en Kodular. No ejecutar contra producción.
