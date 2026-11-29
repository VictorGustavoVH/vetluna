import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { sectionOrder, sections, type Section } from "./data";
import { Icon } from "./shared";

function Brand() {
  return (
    <a className="brand" href="#inicio">
      <Icon name="dog" />
      VetLuna
    </a>
  );
}

export function DesktopSidebar({ route }: { route: Section }) {
  return (
    <Sidebar collapsible="none" className="vetluna-sidebar">
      <SidebarHeader>
        <Brand />
      </SidebarHeader>
      <SidebarContent>
        <nav id="side" aria-label="Navegación principal">
          <SidebarMenu>
            {sectionOrder.map((key) => {
              const { icon, label } = sections[key];
              const active = key === route;

              return (
                <SidebarMenuItem key={key}>
                  <SidebarMenuButton asChild isActive={active}>
                    <a
                      href={`#${key}`}
                      aria-current={active ? "page" : undefined}
                    >
                      <Icon name={icon} />
                      {label}
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </nav>
      </SidebarContent>
    </Sidebar>
  );
}

export function MobileHeader({ onMenu }: { onMenu: () => void }) {
  return (
    <header className="vetluna-mobile-header">
      <Brand />
      <button
        id="hamb"
        className="plain"
        type="button"
        aria-label="Abrir menú"
        aria-haspopup="dialog"
        onClick={onMenu}
      >
        <Icon name="menu-2" />
      </button>
    </header>
  );
}

export function BottomNav({ route }: { route: Section }) {
  const links = [
    { key: "inicio", icon: sections.inicio.icon, label: sections.inicio.label },
    {
      key: "cuidados",
      icon: sections.cuidados.mobileIcon,
      label: sections.cuidados.mobileLabel,
    },
    {
      key: "tratamientos",
      icon: sections.tratamientos.icon,
      label: sections.tratamientos.mobileLabel,
    },
    { key: "expediente", icon: sections.expediente.icon, label: sections.expediente.label },
  ] as const;

  return (
    <nav id="bottom" aria-label="Navegación móvil">
      {links.map(({ key, icon, label }) => (
        <a
          key={key}
          href={`#${key}`}
          className={key === route ? "active" : undefined}
          aria-current={key === route ? "page" : undefined}
        >
          <Icon name={icon} />
          {label}
        </a>
      ))}
    </nav>
  );
}

export function Shortcuts({
  links,
  onNavigate,
}: {
  links: readonly Section[];
  onNavigate?: () => void;
}) {
  return links.map((key) => (
    <a key={key} className="shortcut" href={`#${key}`} onClick={onNavigate}>
      <Icon name={sections[key].icon} />
      {sections[key].label}
      {!onNavigate && <Icon name="chevron-right" />}
    </a>
  ));
}
