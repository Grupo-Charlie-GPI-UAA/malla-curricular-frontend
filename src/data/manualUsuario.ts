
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
      'Permite administrar los perfiles o roles de acceso del sistema (por ejemplo: ADMIN, COORDINADOR, ESTUDIANTE). Cada usuario registrado debe pertenecer obligatoriamente a un rol.',
    secciones: [
      {
        titulo: 'Consultar y buscar roles',
        pasos: [
          'Al ingresar a la pantalla se muestra la tabla completa de roles registrados con su nombre, descripción y estado (Activo/Inactivo).',
          'Escriba en la barra de búsqueda superior para filtrar en tiempo real por nombre o descripción del rol.',
          'Utilice el selector de estado para ver todos los roles, solo los activos o solo los inactivos.',
        ],
      },
      {
        titulo: 'Crear un nuevo rol',
        pasos: [
          'Haga clic en el botón "+ Nuevo Rol" ubicado en la esquina superior derecha.',
          'Complete el campo obligatorio "Nombre del rol" (debe ser único, ej.: COORDINADOR).',
          'Opcionalmente agregue una "Descripción" explicando las responsabilidades del rol.',
          'Defina si el rol inicia como "Activo" mediante la casilla correspondiente y haga clic en "Guardar".',
        ],
      },
      {
        titulo: 'Editar un rol existente',
        pasos: [
          'Ubique el rol en la tabla y haga clic en el botón "Editar" (ícono de lápiz).',
          'Modifique el nombre, la descripción o el estado Activo/Inactivo según necesite.',
          'Haga clic en "Actualizar" para confirmar los cambios.',
        ],
      },
      {
        titulo: 'Eliminar un rol',
        pasos: [
          'Haga clic en el botón "Eliminar" (ícono de papelera) de la fila correspondiente.',
          'Lea el cuadro de confirmación y presione "Sí, eliminar" para confirmar la operación.',
          'Nota: si el rol tiene usuarios asociados, el servidor impedirá su eliminación para proteger la integridad referencial.',
        ],
      },
    ],
    consejos: [
      'Mantenga nombres de rol breves y claros en mayúsculas (ej. ADMIN, COORDINADOR, SECRETARIA) para facilitar su identificación en el sistema.',
    ],
  },

  '/usuarios': {
    ruta: '/usuarios',
    modulo: 'Módulo 1 — Control de Acceso',
    titulo: 'Gestor de Usuarios',
    resumen:
      'Permite dar de alta, consultar, modificar y eliminar cuentas de usuario que acceden a la plataforma, asignando a cada persona sus datos identificatorios (CI, correo electrónico), contraseña encriptada y rol institucional.',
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
          'Seleccione el Rol correspondiente en la lista desplegable y verifique el estado Activo.',
          'Haga clic en "Guardar" para registrar la cuenta. La contraseña se almacena cifrada en el servidor.',
        ],
      },
      {
        titulo: 'Editar un usuario existente',
        pasos: [
          'Presione el botón "Editar" en la fila del usuario deseado.',
          'Modifique los datos requeridos (nombre, CI, correo, rol o estado).',
          'El campo "Nueva contraseña" es opcional al editar: déjelo vacío para conservar la contraseña actual, o escriba al menos 6 caracteres si desea cambiarla.',
          'Presione "Actualizar" para guardar los cambios.',
        ],
      },
      {
        titulo: 'Eliminar un usuario',
        pasos: [
          'Haga clic en el botón "Eliminar" de la fila correspondiente.',
          'Confirme la acción en la ventana emergente de seguridad.',
          'Si prefiere conservar el historial y solo impedir el acceso, edite el usuario y desmarque la casilla "Activo".',
        ],
      },
    ],
    consejos: [
      'Tanto la Cédula de Identidad (CI) como el Correo electrónico deben ser únicos en el sistema.',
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
      'Permite consultar y administrar las relaciones de prerrequisitos entre las asignaturas de los planes de estudio. Esta matriz permite identificar qué materias deben aprobarse previamente para poder cursar otras asignaturas.',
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
          'Seleccione o indique la asignatura a la que desea establecerle un prerrequisito.',
          'Seleccione la asignatura que deberá aprobarse previamente.',
          'Verifique que la relación sea correcta y confirme el registro.',
        ],
      },
      {
        titulo: 'Editar una relación',
        pasos: [
          'Localice la relación que desea modificar en la tabla.',
          'Presione el botón Editar de la fila correspondiente.',
          'Modifique la asignatura o su prerrequisito según corresponda.',
          'Guarde los cambios para actualizar la relación.',
        ],
      },
      {
        titulo: 'Eliminar una relación',
        pasos: [
          'Localice la relación que desea quitar.',
          'Presione el botón Eliminar de la fila correspondiente.',
          'Revise el mensaje de confirmación y confirme la eliminación.',
          'La eliminación de una relación no significa que se elimine la asignatura del catálogo.',
        ],
      },
    ],
    consejos: [
      'Verifique que la asignatura seleccionada como prerrequisito corresponda al plan de estudio adecuado.',
      'Evite establecer relaciones circulares entre asignaturas.',
      'Los registros visibles actualmente son datos de prueba. La conexión con los datos oficiales se incorporará mediante el backend.',
    ],
  },

  '/historial-academico': {
    ruta: '/historial-academico',
    modulo: 'Módulo 5 — Historial Académico',
    titulo: 'Historial Académico',
    resumen:
      'Permite consultar el historial académico de los estudiantes, visualizar las asignaturas cursadas y revisar sus períodos académicos, créditos, calificaciones y estados.',
    secciones: [
      {
        titulo: 'Consultar estudiantes',
        pasos: [
          'Al ingresar a la pantalla se muestra un resumen general de los historiales académicos disponibles.',
          'Utilice el buscador para localizar un estudiante por nombre, matrícula o cédula de identidad.',
          'La tabla presenta información del estudiante, carrera, cantidad de asignaturas según su estado y créditos aprobados.',
        ],
      },
      {
        titulo: 'Filtrar los historiales',
        pasos: [
          'Utilice el selector de carrera para visualizar estudiantes de una carrera determinada.',
          'Utilice el filtro de estado para localizar estudiantes que tengan asignaturas aprobadas, reprobadas o en curso.',
          'Puede combinar los filtros con el buscador para encontrar más rápidamente un estudiante.',
        ],
      },
      {
        titulo: 'Consultar el detalle del historial',
        pasos: [
          'Localice al estudiante en la tabla principal.',
          'Presione el botón de visualización (ícono de ojo) para abrir el detalle de su historial académico.',
          'En la ventana de detalle podrá consultar sus datos personales y académicos.',
          'Revise la tabla de asignaturas para identificar el período, los créditos, la calificación y el estado de cada materia.',
          'Presione el botón de cierre para volver al listado de estudiantes.',
        ],
      },
      {
        titulo: 'Interpretar los estados académicos',
        pasos: [
          'APROBADA: la asignatura figura como aprobada en el historial.',
          'REPROBADA: la asignatura figura como no aprobada.',
          'EN CURSO: la asignatura se encuentra actualmente en desarrollo y todavía no tiene una calificación final.',
        ],
      },
    ],
    consejos: [
      'Verifique la matrícula y la cédula de identidad para asegurarse de consultar al estudiante correcto.',
      'Los créditos aprobados corresponden a las asignaturas que figuran con estado APROBADA.',
      'Los registros visibles actualmente son datos de prueba. La conexión con los historiales oficiales se incorporará mediante el backend.',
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
  '/prerrequisitos',
  '/historial-academico',
] as const;

export function getManualForPath(pathname: string): ManualPantalla {
  const normalized =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname;

  return MANUAL_USUARIO[normalized] ?? MANUAL_USUARIO['/'];
}

