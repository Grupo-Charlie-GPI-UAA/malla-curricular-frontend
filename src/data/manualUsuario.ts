
export interface ManualStepSection {
  titulo: string;
  pasos: string[];
}

export interface ManualPantalla {
  ruta: string;
  modulo: string;
  titulo: string;
  resumen: string;
  secciones: ManualStepSection[];
  consejos: string[];
}

export const MANUAL_USUARIO: Record<string, ManualPantalla> = {
  '/login': {
    ruta: '/login',
    modulo: 'Módulo 1 — Control de Acceso',
    titulo: 'Inicio de Sesión',
    resumen:
      'Esta pantalla permite autenticar a los usuarios registrados en el Software de Gestión de Malla Curricular de la UAA mediante correo electrónico institucional y contraseña. Al validar las credenciales, el sistema emite un token JWT seguro que habilita el acceso al Menú Principal y a todos los módulos del sistema.',
    secciones: [
      {
        titulo: 'Cómo iniciar sesión',
        pasos: [
          'Ingrese su correo electrónico institucional en el campo "Correo electrónico" (por ejemplo: admin@uaa.edu.py).',
          'Escriba su contraseña en el campo "Contraseña". Puede hacer clic en el ícono del ojo para mostrar u ocultar los caracteres escritos.',
          'Presione el botón "Iniciar Sesión" o pulse la tecla Enter.',
          'Si las credenciales son válidas y el usuario se encuentra activo, el sistema lo redirigirá automáticamente al Menú Principal (Dashboard).',
        ],
      },
      {
        titulo: 'Resolución de problemas de acceso',
        pasos: [
          'Si aparece el mensaje "Credenciales inválidas", verifique que el correo y la contraseña estén correctamente escritos (respetando mayúsculas y minúsculas).',
          'Si aparece "Usuario inactivo", solicite a un Administrador que habilite nuevamente su cuenta desde el Gestor de Usuarios.',
          'Si no se establece conexión con el servidor, asegúrese de que el servicio Backend esté ejecutándose.',
        ],
      },
    ],
    consejos: [
      'Presione la tecla F1 en cualquier pantalla del sistema para abrir este Manual de Usuario Contextual.',
      'Por seguridad, cierre su sesión al finalizar su trabajo si utiliza un equipo compartido.',
    ],
  },

  '/': {
    ruta: '/',
    modulo: 'Inicio — Menú Principal',
    titulo: 'Panel Principal',
    resumen:
      'El Panel Principal ofrece una vista general del estado actual de la base de datos académica (cantidad de roles, usuarios, facultades, carreras, planes de estudio y asignaturas) junto con accesos directos organizados según los tres módulos del Incremento 1.',
    secciones: [
      {
        titulo: 'Navegación por el sistema',
        pasos: [
          'Utilice la barra lateral izquierda fija para desplazarse directamente hacia cualquier pantalla agrupada por módulo: Control de Acceso, Estructura Académica y Asignatura.',
          'También puede utilizar las tarjetas de resumen y accesos directos del centro del Dashboard para abrir cada pantalla con un clic.',
          'En pantallas pequeñas o dispositivos móviles, presione el botón de menú (☰) en la barra superior para desplegar u ocultar la barra lateral.',
        ],
      },
      {
        titulo: 'Ayuda contextual y sesión de usuario',
        pasos: [
          'En la barra superior siempre encontrará el botón "[F1] Manual de Usuario" (o puede pulsar la tecla F1 en el teclado) para consultar las instrucciones específicas de la pantalla donde se encuentra.',
          'En el área de perfil puede visualizar su nombre completo, su rol asignado y el botón "Cerrar Sesión" para salir de forma segura.',
        ],
      },
    ],
    consejos: [
      'Para configurar una malla curricular completa desde cero, siga este orden recomendado: Facultades → Carreras → Planes de Estudio → Asignaturas → Estructura Semestral.',
    ],
  },

  '/roles': {
    ruta: '/roles',
    modulo: 'Módulo 1 — Control de Acceso',
    titulo: 'Gestor de Roles',
    resumen:
      'Permite administrar los perfiles de acceso del sistema (exclusivo para el rol ADMIN). Los 5 roles base institucionales (ADMIN, COORDINADOR, SECRETARIA, DOCENTE y ESTUDIANTE) figuran bloqueados como "Sistema (Bloqueado)" para proteger la matriz oficial, mientras que se pueden crear y personalizar roles adicionales definiendo permisos granulares por módulo.',
    secciones: [
      {
        titulo: 'Consultar roles y ver su matriz de permisos',
        pasos: [
          'La tabla muestra el nombre del rol, si corresponde a un rol de "Sistema (Bloqueado)" o "Personalizado", su descripción, un resumen visual de módulos habilitados y su estado.',
          'Utilice el botón "Ver permisos" (ícono de ojo) en cualquier fila para inspeccionar en solo lectura los permisos asignados por módulo, incluidos los 5 roles base bloqueados.',
          'Use el buscador o el selector de estado para filtrar los roles registrados.',
        ],
      },
      {
        titulo: 'Crear un nuevo rol personalizado',
        pasos: [
          'Haga clic en "+ Nuevo Rol" en la esquina superior derecha.',
          'Ingrese un Nombre único (ej.: AUDITOR, DIRECTOR_CARRERA), una Descripción opcional y su estado Activo.',
          'En la grilla de 7 módulos, seleccione el nivel de acceso para cada módulo: "Sin acceso", "Solo lectura" o "Gestión" (Malla Dinámica e Informes son de consulta y solo ofrecen Sin acceso o Solo lectura).',
          'Haga clic en "Guardar Rol" para registrar el perfil personalizado.',
        ],
      },
      {
        titulo: 'Editar o eliminar un rol personalizado',
        pasos: [
          'Los roles base del sistema tienen los botones Editar y Eliminar ocultos para impedir alteraciones accidentales.',
          'En roles personalizados, utilice Editar (ícono de lápiz) para ajustar nombre, estado o la matriz de permisos de los 7 módulos.',
          'Para quitar un rol personalizado sin usuarios asignados, presione Eliminar (ícono de papelera) y confirme la operación.',
        ],
      },
    ],
    consejos: [
      'Los 5 roles base del sistema no pueden editarse ni eliminarse; cree un rol personalizado si necesita una combinación distinta de permisos.',
      'Asigne siempre el principio de mínimo privilegio configurando solo los módulos estrictamente necesarios en cada rol personalizado.',
    ],
  },

  '/usuarios': {
    ruta: '/usuarios',
    modulo: 'Módulo 1 — Control de Acceso',
    titulo: 'Gestor de Usuarios',
    resumen:
      'Permite dar de alta, consultar y administrar cuentas de usuario institucionales con sus datos identificatorios (CI, correo electrónico), contraseña cifrada y rol asignado. El alcance varía según el rol: ADMIN tiene control total, mientras que SECRETARIA puede registrar usuarios no-ADMIN y editar datos básicos sin modificar el rol ni eliminar cuentas.',
    secciones: [
      {
        titulo: 'Consultar y filtrar usuarios',
        pasos: [
          'La tabla muestra nombre completo, cédula de identidad (CI), correo electrónico, rol asignado y estado de cada usuario.',
          'Utilice el buscador para filtrar por nombre, CI o correo electrónico.',
          'Utilice el selector "Filtrar por rol" para listar únicamente los usuarios pertenecientes a un rol específico.',
        ],
      },
      {
        titulo: 'Crear un nuevo usuario',
        pasos: [
          'Presione el botón "+ Nuevo Usuario".',
          'Ingrese Nombre completo, Cédula de Identidad (CI única), Correo electrónico (único) y una Contraseña de al menos 6 caracteres.',
          'Seleccione el Rol correspondiente en la lista desplegable (para SECRETARIA la opción ADMIN está restringida) y presione "Guardar Usuario".',
        ],
      },
      {
        titulo: 'Editar un usuario existente',
        pasos: [
          'Presione el botón "Editar" en la fila del usuario deseado.',
          'Modifique los datos básicos requeridos (nombre, CI, correo, contraseña opcional o estado).',
          'Alcance de Secretaría: al editar una cuenta existente, el selector de Rol permanece bloqueado ya que Secretaría no puede modificar el rol asignado ni editar cuentas ADMIN.',
          'Presione "Actualizar" para guardar los cambios.',
        ],
      },
      {
        titulo: 'Eliminar o desactivar un usuario',
        pasos: [
          'Solo el rol ADMIN (o roles personalizados con gestión completa de usuarios) dispone del botón "Eliminar".',
          'Si prefiere conservar el historial académico del usuario y solo impedir el acceso, edite la cuenta y desmarque la casilla "Usuario activo".',
        ],
      },
    ],
    consejos: [
      'Tanto la Cédula de Identidad (CI) como el Correo electrónico deben ser únicos en el sistema.',
      'Si un usuario necesita cambiar de rol (por ejemplo, de ESTUDIANTE a DOCENTE), solicite la operación a un usuario con rol ADMIN.',
    ],
  },

  '/facultades': {
    ruta: '/facultades',
    modulo: 'Módulo 2 — Estructura Académica',
    titulo: 'Gestión de Facultades',
    resumen:
      'Administra el catálogo de facultades o unidades académicas de la Universidad Autónoma de Asunción (ej.: FACYT — Facultad de Ciencias y Tecnología). Las facultades agrupan a las distintas carreras.',
    secciones: [
      {
        titulo: 'Consultar y buscar facultades',
        pasos: [
          'Visualice todas las facultades registradas con su código institucional, nombre completo y estado.',
          'Use el buscador para encontrar rápidamente una facultad por código o nombre, y el filtro de estado para alternar entre activas e inactivas.',
        ],
      },
      {
        titulo: 'Crear una nueva facultad',
        pasos: [
          'Haga clic en "+ Nueva Facultad".',
          'Ingrese el "Código" único (ej.: FACYT, FACEA, FAJ) y el "Nombre" completo de la facultad.',
          'Marque o desmarque el estado "Activo" y presione "Guardar".',
        ],
      },
      {
        titulo: 'Editar una facultad',
        pasos: [
          'Haga clic en el botón "Editar" en la fila de la facultad deseada.',
          'Actualice el código, nombre o estado y presione "Actualizar".',
        ],
      },
      {
        titulo: 'Eliminar una facultad',
        pasos: [
          'Haga clic en "Eliminar" y confirme en el diálogo de advertencia.',
          'Recuerde que si la facultad tiene carreras asociadas, deberá reasignar o eliminar primero dichas carreras.',
        ],
      },
    ],
    consejos: [
      'Registre primero todas las facultades antes de cargar el Directorio de Carreras.',
    ],
  },

  '/carreras': {
    ruta: '/carreras',
    modulo: 'Módulo 2 — Estructura Académica',
    titulo: 'Directorio de Carreras',
    resumen:
      'Gestiona las carreras universitarias vinculadas a cada facultad, registrando su código, nombre, título otorgado al egresado, duración en semestres y estado.',
    secciones: [
      {
        titulo: 'Consultar y filtrar carreras',
        pasos: [
          'Use el selector "Filtrar por Facultad" para consultar en el servidor únicamente las carreras de una facultad específica o ver todas.',
          'Use el cuadro de búsqueda para filtrar adicionalmente por código, nombre de carrera o título otorgado.',
        ],
      },
      {
        titulo: 'Crear una nueva carrera',
        pasos: [
          'Haga clic en "+ Nueva Carrera".',
          'Seleccione la Facultad a la que pertenece la carrera.',
          'Complete Código (único, ej.: INF), Nombre de la carrera, Título otorgado (ej.: Ingeniero en Informática) y Duración en semestres (mínimo 1).',
          'Verifique el estado Activo y presione "Guardar".',
        ],
      },
      {
        titulo: 'Editar una carrera',
        pasos: [
          'Presione "Editar" sobre la carrera que desea modificar.',
          'Actualice cualquiera de los campos, incluida su facultad o duración en semestres, y haga clic en "Actualizar".',
        ],
      },
      {
        titulo: 'Eliminar una carrera',
        pasos: [
          'Haga clic en "Eliminar" y confirme la acción en el cuadro de confirmación.',
          'Si la carrera posee planes de estudio asociados, el sistema protegerá la integridad de los datos.',
        ],
      },
    ],
    consejos: [
      'La duración en semestres definida aquí sirve como referencia al organizar la Estructura Semestral de sus planes de estudio.',
    ],
  },

  '/planes-estudio': {
    ruta: '/planes-estudio',
    modulo: 'Módulo 2 — Estructura Académica',
    titulo: 'Planes de Estudio',
    resumen:
      'Permite administrar las distintas versiones o resoluciones de planes de estudio de cada carrera (por ejemplo: Plan 2024 — Res. 001/2024), indicando su año de vigencia, total de créditos y estado vigente/histórico.',
    secciones: [
      {
        titulo: 'Consultar y filtrar planes de estudio',
        pasos: [
          'Seleccione una carrera en el filtro "Filtrar por Carrera" para ver únicamente sus planes de estudio.',
          'Utilice el buscador para filtrar por nombre de plan, código de resolución o año de vigencia.',
        ],
      },
      {
        titulo: 'Crear un nuevo plan de estudio',
        pasos: [
          'Haga clic en "+ Nuevo Plan de Estudio".',
          'Seleccione la Carrera asociada.',
          'Complete el Nombre del Plan (ej.: Plan 2024), el Código de Resolución (ej.: Res. 001/2024), el Año de Vigencia (mínimo 1990) y el Total de Créditos.',
          'Marque la opción "Plan vigente" si corresponde a la malla activa y presione "Guardar".',
        ],
      },
      {
        titulo: 'Editar un plan de estudio',
        pasos: [
          'Haga clic en "Editar" en la fila del plan correspondiente.',
          'Modifique resolución, año, nombre, créditos, carrera o vigencia y presione "Actualizar".',
        ],
      },
      {
        titulo: 'Eliminar un plan de estudio',
        pasos: [
          'Presione "Eliminar" y confirme la operación en el diálogo de seguridad.',
          'Atención: eliminar un plan también eliminará su estructura semestral vinculada.',
        ],
      },
    ],
    consejos: [
      'Una vez creado el plan de estudio, diríjase a "Estructura Semestral" en el Módulo 3 para cargar sus asignaturas por semestre.',
    ],
  },

  '/asignaturas': {
    ruta: '/asignaturas',
    modulo: 'Módulo 3 — Asignatura',
    titulo: 'Ficha de Materias (Asignaturas)',
    resumen:
      'Centraliza el catálogo maestro de asignaturas o materias de la universidad, definiendo código único, nombre, créditos presenciales, créditos de práctica, total de créditos y estado.',
    secciones: [
      {
        titulo: 'Consultar y buscar asignaturas',
        pasos: [
          'Utilice el buscador superior para filtrar instantáneamente por código (ej.: INF101) o por nombre de la materia (ej.: Algoritmos).',
          'Puede combinar la búsqueda con el filtro de estado (Todas, Activas, Inactivas).',
          'La tabla muestra las columnas Código, Nombre de la Asignatura, Créd. Presenciales, Créd. Práctica, Total Créditos y Estado.',
        ],
      },
      {
        titulo: 'Crear una nueva asignatura',
        pasos: [
          'Presione el botón "+ Nueva Asignatura" (disponible para roles ADMIN y COORDINADOR).',
          'Complete Código único, Nombre de la materia, Créditos Presenciales y Créditos de Práctica; el Total Créditos se calcula automáticamente como la suma de ambos.',
          'Confirme el estado Activo y haga clic en "Guardar Asignatura".',
        ],
      },
      {
        titulo: 'Editar una asignatura',
        pasos: [
          'Haga clic en el botón "Editar" en la fila de la asignatura.',
          'Actualice los campos deseados y haga clic en "Actualizar". Los cambios se reflejarán automáticamente en los planes que utilicen esta materia.',
        ],
      },
      {
        titulo: 'Eliminar una asignatura',
        pasos: [
          'Haga clic en "Eliminar" y confirme en el cuadro de advertencia.',
          'Si la asignatura ya estaba asignada a un plan, su vínculo quedará liberado en el plan.',
        ],
      },
    ],
    consejos: [
      'Una misma asignatura del catálogo maestro puede reutilizarse en múltiples planes de estudio o carreras desde la Estructura Semestral.',
    ],
  },

  '/estructura-semestral': {
    ruta: '/estructura-semestral',
    modulo: 'Módulo 3 — Asignatura',
    titulo: 'Estructura Semestral (Malla Curricular)',
    resumen:
      'Permite diseñar y visualizar la malla curricular de un Plan de Estudio organizando las materias agrupadas por semestre (Semestre 1, Semestre 2, etc.) en orden secuencial. Soporta tanto asignaturas obligatorias y optativas específicas como espacios reservados (slots) para materias OPTATIVAS sin asignatura fija.',
    secciones: [
      {
        titulo: 'Consultar la estructura semestral de un plan',
        pasos: [
          'Seleccione primero la "Carrera" en el panel de filtros superior.',
          'Luego seleccione el "Plan de Estudio" correspondiente. El sistema cargará automáticamente las materias agrupadas por semestre y ordenadas por su número de orden.',
          'En la barra de resumen podrá verificar el total de materias, cuántas son obligatorias u optativas y los créditos acumulados frente al total definido en el plan.',
        ],
      },
      {
        titulo: 'Agregar una asignatura o un slot de optativa',
        pasos: [
          'Haga clic en "+ Agregar al Plan" en la parte superior, o use el botón "+ Agregar aquí" directamente dentro del encabezado de un semestre específico.',
          'Indique el Número de Semestre, el Orden de visualización dentro del semestre y el Tipo (OBLIGATORIA u OPTATIVA).',
          'Para una materia específica, elija la asignatura del catálogo en el selector.',
          'Para crear un espacio reservado de electiva/optativa libre, seleccione tipo "OPTATIVA" y marque la opción "Slot de Optativa sin asignatura fija" (o deje la asignatura en "Sin asignatura fija").',
          'Haga clic en "Agregar al Plan" para guardar y actualizar la vista semestral.',
        ],
      },
      {
        titulo: 'Editar semestre, tipo, orden o asignatura',
        pasos: [
          'En la tarjeta de la materia dentro del semestre, presione el botón "Editar" (ícono de lápiz).',
          'Puede mover la materia a otro semestre cambiando el "Número de Semestre", cambiar su "Orden", alternar entre OBLIGATORIA y OPTATIVA o reemplazar la asignatura.',
          'Haga clic en "Guardar cambios" para actualizar la malla inmediatamente.',
        ],
      },
      {
        titulo: 'Quitar una asignatura del plan',
        pasos: [
          'En la tarjeta de la materia, presione el botón "Quitar" (ícono de papelera).',
          'Confirme la acción en la ventana de confirmación. Esto solo la quita del plan seleccionado sin eliminar la asignatura del catálogo maestro.',
        ],
      },
    ],
    consejos: [
      'Los slots de Optativa sin asignatura fija se muestran destacados con un borde punteado para distinguirlos visualmente de las materias fijas.',
      'El campo "Orden" determina la posición de arriba hacia abajo dentro de cada columna de semestre.',
    ],
  },

  '/prerrequisitos': {
    ruta: '/prerrequisitos',
    modulo: 'Módulo 4 — Prerrequisitos',
    titulo: 'Matriz de Prerrequisitos',
    resumen:
      'Permite consultar y administrar las relaciones de prerrequisitos entre las asignaturas de los planes de estudio.',
    secciones: [
      {
        titulo: 'Consultar y buscar prerrequisitos',
        pasos: [
          'Al ingresar a la pantalla se muestra la matriz con las relaciones entre las asignaturas y sus respectivos prerrequisitos.',
          'Utilice el buscador para localizar una asignatura por su código o nombre.',
          'Revise las columnas de asignatura y prerrequisito para identificar qué materia debe aprobarse antes de cursar otra.',
        ],
      },
      {
        titulo: 'Registrar un prerrequisito',
        pasos: [
          'Presione el botón para agregar un nuevo prerrequisito.',
          'Seleccione la asignatura a la que desea establecerle un prerrequisito.',
          'Seleccione la asignatura que deberá aprobarse previamente.',
          'Verifique que la relación sea correcta y confirme el registro.',
        ],
      },
      {
        titulo: 'Editar o eliminar una relación',
        pasos: [
          'Localice la relación que desea modificar o quitar.',
          'Utilice los botones Editar o Eliminar de la fila correspondiente.',
          'Confirme los cambios o la eliminación según corresponda.',
        ],
      },
    ],
    consejos: [
      'Verifique que la asignatura seleccionada como prerrequisito corresponda al plan de estudio adecuado.',
      'Evite establecer relaciones circulares entre asignaturas.',
      'Revise que los prerrequisitos estén correctamente asociados a cada asignatura.',
    ],
  },

  '/correlativas': {
    ruta: '/correlativas',
    modulo: 'Módulo 4 — Matriz de Prerrequisitos',
    titulo: 'Correlativas Directas',
    resumen:
      'Permite definir qué materias deben estar aprobadas para poder cursar otra dentro de un Plan de Estudio. Cada correlativa vincula una materia con su requisito, y ambas deben pertenecer al mismo plan.',
    secciones: [
      {
        titulo: 'Consultar las correlativas de un plan',
        pasos: [
          'Seleccione la Carrera y luego el Plan de Estudio en el panel superior.',
          'La tabla muestra cada correlativa: la materia, la materia que exige tener aprobada y el semestre de cada una.',
          'Use el buscador para filtrar por código o nombre de la materia o del requisito.',
          'Con el filtro Solo con advertencia puede revisar las correlativas cuyo requisito está en el mismo semestre o en uno posterior.',
        ],
      },
      {
        titulo: 'Registrar una nueva correlativa',
        pasos: [
          'Haga clic en Nueva Correlativa.',
          'Seleccione la materia que se quiere habilitar.',
          'Seleccione la materia que debe estar aprobada previamente.',
          'Revise las advertencias y haga clic en Registrar.',
        ],
      },
      {
        titulo: 'Editar o eliminar una correlativa',
        pasos: [
          'Presione Editar para modificar la materia o el requisito.',
          'Presione Eliminar para quitar el vínculo y confirme la acción.',
          'Las dos materias siguen perteneciendo al plan.',
        ],
      },
    ],
    consejos: [
      'El sistema no permite que una materia sea correlativa de sí misma ni registrar dos veces la misma correlativa.',
      'Tampoco permite ciclos entre asignaturas.',
      'Los espacios optativos sin asignatura fija no admiten correlativas.',
      'Si una materia se quita del plan en la Estructura Semestral, sus correlativas se eliminan automáticamente.',
    ],
  },

  '/creditos-minimos': {
    ruta: '/creditos-minimos',
    modulo: 'Módulo 4 — Matriz de Prerrequisitos',
    titulo: 'Créditos Mínimos',
    resumen:
      'Permite definir cuántos créditos aprobados necesita el estudiante para habilitar una materia del plan. Cada materia admite una sola condición de créditos.',
    secciones: [
      {
        titulo: 'Consultar las condiciones de un plan',
        pasos: [
          'Seleccione la Carrera y luego el Plan de Estudio en el panel superior.',
          'La tabla muestra cada materia con sus créditos mínimos y qué porcentaje representan del total de créditos del plan.',
          'Use el buscador para filtrar por código o nombre de la materia.',
        ],
      },
      {
        titulo: 'Registrar una condición de créditos',
        pasos: [
          'Haga clic en Nueva Condición.',
          'Elija la materia que se habilita.',
          'Ingrese los créditos mínimos aprobados.',
          'Haga clic en Registrar.',
        ],
      },
      {
        titulo: 'Editar o eliminar una condición',
        pasos: [
          'Presione Editar para modificar los créditos.',
          'Presione Eliminar para quitar la condición y confirme la acción.',
          'La materia sigue perteneciendo al plan.',
        ],
      },
    ],
    consejos: [
      'El total de créditos del plan limita el valor máximo permitido.',
      'Si una materia se quita del plan en la Estructura Semestral, su condición de créditos se elimina automáticamente.',
    ],
  },

  '/historial-academico': {
    ruta: '/historial-academico',
    modulo: 'Módulo 5 — Historial Académico',
    titulo: 'Historial Académico',
    resumen:
      'Permite consultar y administrar los registros del historial académico de los estudiantes mediante tres modalidades: consulta y registro individual por modal (CRUD), Carga Rápida por Semestre para actualización ágil de todo un semestre e importación masiva mediante archivo JSON.',
    secciones: [
      {
        titulo: 'Consultar el historial registrado',
        pasos: [
          'En la pestaña "Historial Registrado" visualizará el resumen de estudiantes, materias aprobadas, en curso y reprobadas.',
          'Use el buscador (nombre, CI o correo) y el filtro por estado para localizar rápidamente a un estudiante.',
          'Haga clic en el botón de detalle (ícono de ojo) para ver todas las materias cursadas, períodos, calificaciones, intentos y editar o eliminar registros si posee permiso de gestión.',
        ],
      },
      {
        titulo: 'Carga Rápida por Semestre (roles con gestión)',
        pasos: [
          'Cambie a la pestaña "Carga Rápida por Semestre" en la parte superior.',
          'Seleccione el Estudiante (filtrado exclusivamente a usuarios con rol ESTUDIANTE), la Carrera, el Plan de Estudio (mostrado como "Carrera — Plan") y el Período por defecto (ej.: 2026-1).',
          'Despliegue cada bloque de Semestre para ver todas las materias del plan cruzadas contra el historial actual del estudiante.',
          'Edite inline el Estado, la Nota (0 a 5, opcional) y el Período, y presione "Guardar" en la fila o "Guardar cambios del semestre" para guardar en secuencia todas las filas modificadas respetando las validaciones de prerrequisitos.',
        ],
      },
      {
        titulo: 'Registro individual por modal e importación JSON',
        pasos: [
          'En la pestaña "Historial Registrado", utilice "+ Nuevo registro" para cargar una materia puntual mediante el formulario modal (con selector de estudiantes filtrado y planes identificados con su carrera).',
          'Para cargas masivas, presione "Seleccionar JSON", elija un archivo con el formato institucional y haga clic en "Importar archivo"; el sistema informará cuántos registros fueron importados y el motivo de cualquier fila rechazada.',
        ],
      },
    ],
    consejos: [
      'En la Carga Rápida por Semestre, guarde los semestres en orden ascendente (Semestre 1, luego Semestre 2, etc.) para que las validaciones de correlativas del servidor reconozcan las materias aprobadas.',
      'El período académico debe seguir siempre el formato AAAA-1 o AAAA-2 (por ejemplo: 2026-1).',
    ],
  },

  '/malla-dinamica': {
    ruta: '/malla-dinamica',
    modulo: 'Módulo 6 — Malla Dinámica',
    titulo: 'Malla Curricular Dinámica',
    resumen:
      'Presenta la malla curricular completa del plan de estudio en columnas horizontales por semestre, integrando el estado de cada materia, el filtro rápido "Solo Habilitadas para inscribir" con el resumen del próximo semestre, la cadena interactiva de prerrequisitos y el simulador de escenarios.',
    secciones: [
      {
        titulo: 'Consultar la malla curricular dinámica',
        pasos: [
          'Seleccione la Carrera y luego el Plan de Estudio en el panel superior (si llegó desde "Planes de Estudio", el plan se preselecciona automáticamente).',
          'Según su rol: ADMIN, COORDINADOR y SECRETARIA pueden elegir cualquier estudiante; ESTUDIANTE consulta automáticamente su propio avance; y DOCENTE visualiza directamente el plan sin selector de estudiantes para simular escenarios académicos.',
          'Revise los KPIs superiores: créditos aprobados sobre totales, porcentaje de avance con barra de progreso, materias aprobadas, habilitadas, en curso y bloqueadas.',
        ],
      },
      {
        titulo: 'Usar el filtro "Solo Habilitadas" y explorar prerrequisitos',
        pasos: [
          'Utilice la barra de filtros rápidos (Todas, Solo Habilitadas para inscribir, Aprobadas, En curso, Bloqueadas) para destacar de inmediato las materias de interés.',
          'Revise el resumen compacto de "Materias Habilitadas para el próximo semestre" con el total de materias y créditos disponibles para inscripción; haga clic en cualquier chip para inspeccionar esa asignatura.',
          'Haga clic en cualquier tarjeta de la malla para resaltar sus prerrequisitos directos y las materias que desbloquea, y consultar créditos, nota, período y motivos de bloqueo.',
        ],
      },
      {
        titulo: 'Utilizar el Modo Simulación de materias habilitadas',
        pasos: [
          'Presione "Modo Simulación" (disponible para roles habilitados; SECRETARIA opera en modo solo consulta). El aviso superior confirma que la simulación es temporal y no altera el historial oficial.',
          'Haga clic sobre cualquier asignatura fija para marcarla o desmarcarla como aprobada hipotéticamente y recalcular en tiempo real créditos proyectados y nuevas materias habilitadas.',
          'Presione "Restablecer simulación" para volver al estado real o "Salir de Simulación" para regresar al modo de consulta.',
        ],
      },
    ],
    consejos: [
      'Use el filtro "Solo Habilitadas para inscribir" antes de cada período académico para planificar rápidamente la matrícula del próximo semestre.',
      'Los cambios realizados en el Modo Simulación nunca modifican la base de datos ni el historial académico oficial.',
    ],
  },

  '/informes': {
    ruta: '/informes',
    modulo: 'Módulo 7 — Informes',
    titulo: 'Informes Académicos',
    resumen:
      'Permite generar, previsualizar con membrete institucional de la UAA, imprimir o exportar a PDF y descargar en CSV los reportes oficiales del sistema según permisos de rol: Malla Curricular y Prerrequisitos, Avance Curricular del Estudiante y Resumen de Oferta Académica Institucional.',
    secciones: [
      {
        titulo: 'Seleccionar el tipo de informe',
        pasos: [
          'Elija una de las pestañas habilitadas para su perfil: ADMIN, COORDINADOR y SECRETARIA acceden a los 3 informes; DOCENTE accede a Malla y Resumen de Oferta (sin Avance individual); ESTUDIANTE accede a Malla y su propio Avance Curricular (sin Oferta).',
          'Malla Curricular y Prerrequisitos: seleccione Carrera y Plan de Estudio para listar materias por semestre, créditos, correlativas y créditos mínimos.',
          'Avance Curricular del Estudiante: seleccione Carrera, Plan de Estudio y Estudiante (para ESTUDIANTE se consulta automáticamente su propio avance).',
          'Resumen de Oferta Académica UAA: muestra el consolidado institucional de facultades, carreras, planes vigentes y catálogo de asignaturas.',
        ],
      },
      {
        titulo: 'Revisar la vista previa institucional',
        pasos: [
          'Verifique en el membrete superior el escudo de la UAA, la fecha de emisión, el usuario emisor y los filtros aplicados al reporte.',
          'Analice las tarjetas de KPIs resumidos y la tabla detallada correspondiente al informe seleccionado.',
          'Presione "Actualizar" si necesita recargar los datos más recientes desde el servidor.',
        ],
      },
      {
        titulo: 'Exportar a PDF (Imprimir) o descargar en CSV',
        pasos: [
          'Haga clic en "Exportar / Imprimir PDF" para abrir el diálogo de impresión del navegador. El diseño de impresión oculta automáticamente el menú lateral, la barra superior y los controles para generar un documento limpio listo para guardar como PDF o imprimir en hoja A4.',
          'Haga clic en "Exportar CSV" para descargar inmediatamente la tabla visible en un archivo compatible con Microsoft Excel y LibreOffice Calc (codificado en UTF-8).',
        ],
      },
    ],
    consejos: [
      'En el diálogo de impresión del navegador, active la opción "Gráficos de fondo" si desea conservar los colores suaves de las insignias de estado en el PDF.',
      'Verifique los filtros seleccionados antes de emitir el reporte oficial para asegurarse de que correspondan a la carrera, plan o estudiante correcto.',
    ],
  },
};

export const MANUAL_ROUTES_ORDER = [
  '/login',
  '/',
  '/roles',
  '/usuarios',
  '/facultades',
  '/carreras',
  '/planes-estudio',
  '/asignaturas',
  '/estructura-semestral',
  '/correlativas',
  '/creditos-minimos',
  '/historial-academico',
  '/malla-dinamica',
  '/informes',
] as const;

export function getManualForPath(pathname: string): ManualPantalla {
  const normalized =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname;

  return MANUAL_USUARIO[normalized] ?? MANUAL_USUARIO['/'];
}